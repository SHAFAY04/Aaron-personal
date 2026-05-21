import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import path from 'path';
import fs, { promises as fsPromises } from 'fs';
import puppeteer, { Browser, Page, PDFOptions } from 'puppeteer';
import puppeteerCore from 'puppeteer-core';
import handlebars from 'handlebars';

@Injectable()
export class PuppeteerPdfService implements OnModuleDestroy {
  private logger = new Logger(PuppeteerPdfService.name);
  private browser: Browser | null = null;
  private defaultLaunchOptions = {
    // headless: 'new' as any, // works with recent puppeteer versions
    // args: [
    //   '--no-sandbox',
    //   '--disable-setuid-sandbox',
    //   '--disable-dev-shm-usage',
    //   '--disable-gpu',
    // ],

    headless: true, // works with recent puppeteer versions
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--enable-logging',
      '--v=1',
    ],
  };

//   /**
//    * After SWOT is split into multiple `.page.report-page-swot--split` sheets, each
//    * must match other report pages: 11in, absolute footer, clipped content area.
//    */
//   private static readonly pdfSwotSplitPrintCss = `
// @media print {
//   .page.report-page-swot[data-swot-single="1"],
//   .page.report-page-swot--split {
//     display: block !important;
//     position: relative !important;
//     width: 8.5in !important;
//     height: 11in !important;
//     min-height: 11in !important;
//     max-height: 11in !important;
//     overflow: hidden !important;
//     page-break-after: always !important;
//     box-sizing: border-box !important;
//   }
//   .page.report-page-swot[data-swot-single="1"] .content-page,
//   .page.report-page-swot--split .content-page {
//     max-height: calc(11in - 120px) !important;
//     overflow: hidden !important;
//   }
//   .page.report-page-swot[data-swot-single="1"] .page-footer,
//   .page.report-page-swot--split .page-footer {
//     position: absolute !important;
//     bottom: 0 !important;
//     left: 0 !important;
//     right: 0 !important;
//     margin-top: 0 !important;
//   }
//   .page.report-page-swot--split .c3-swot-dynamic,
//   .page.report-page-swot[data-swot-single="1"] .c3-swot-dynamic {
//     display: flex !important;
//     flex-direction: column !important;
//     gap: 12px !important;
//   }
//   .page.report-page-swot--split .c3-swot-row,
//   .page.report-page-swot[data-swot-single="1"] .c3-swot-row {
//     display: grid !important;
//     grid-template-columns: 1fr 1fr !important;
//     gap: 12px !important;
//   }
// }
// `;

  /**
   * One tall `.report-page-swot` becomes multiple 11in pages so each PDF sheet gets
   * header + footer (Chromium does not repeat them across fragments of one div).
   */
  private async splitSwotPagesForPdf(page: Page): Promise<void> {
    const splitCount = await page.evaluate(() => {
      const marginY = (el: Element) => {
        const s = getComputedStyle(el);
        return (
          (parseFloat(s.marginTop) || 0) + (parseFloat(s.marginBottom) || 0)
        );
      };
      const blockHeight = (el: Element) => {
        return el.getBoundingClientRect().height + marginY(el);
      };

      const swots = document.querySelectorAll('.report-page-swot');
      if (swots.length === 0) return 0;
      // Already split into multiple Letter pages (or finalized single-page layout)
      if (swots.length > 1) return 0;
      const swot = swots[0] as HTMLElement;
      if (swot.getAttribute('data-swot-single') === '1') return 0;

      const header = swot.querySelector('.page-header');
      const footer = swot.querySelector('.page-footer');
      const content = swot.querySelector('.content-page');
      if (!header || !footer || !content) return 0;

      const LETTER_CSS_PX = 11 * 96;
      const swotEl = swot;
      const contentEl = content as HTMLElement;
      const prevPageStyle = swotEl.getAttribute('style') || '';
      swotEl.style.height = 'auto';
      swotEl.style.minHeight = '0';
      swotEl.style.maxHeight = 'none';
      swotEl.style.overflow = 'visible';
      contentEl.style.maxHeight = 'none';
      contentEl.style.overflow = 'visible';
      void swotEl.offsetHeight;

      const headerH = header.getBoundingClientRect().height;
      const footerH = footer.getBoundingClientRect().height;
      const cs = getComputedStyle(contentEl);
      const padY =
        (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      const maxBody = (LETTER_CSS_PX - headerH - footerH - padY) * 0.97;

      const units: Element[] = [];
      const heights: number[] = [];
      for (const ch of Array.from(content.children)) {
        if (ch.classList.contains('c3-swot-dynamic')) {
          for (const r of Array.from(
            ch.querySelectorAll(':scope > .c3-swot-row'),
          )) {
            units.push(r);
            heights.push(blockHeight(r));
          }
        } else {
          units.push(ch);
          heights.push(blockHeight(ch));
        }
      }

      for (const u of units) {
        u.remove();
      }
      contentEl.replaceChildren();

      const total = heights.reduce((a, b) => a + b, 0);

      function rebuildSinglePage(children: Element[]) {
        let rowWrap: HTMLDivElement | null = null;
        for (const u of children) {
          if (u.classList.contains('c3-swot-row')) {
            if (!rowWrap) {
              rowWrap = document.createElement('div');
              rowWrap.className = 'c3-swot-dynamic';
              contentEl.appendChild(rowWrap);
            }
            rowWrap.appendChild(u);
          } else {
            rowWrap = null;
            contentEl.appendChild(u);
          }
        }
      }

      if (total <= maxBody) {
        rebuildSinglePage(units);
        swotEl.setAttribute('data-swot-single', '1');
        swotEl.classList.remove('report-page-swot--split');
        swotEl.removeAttribute('style');
        if (prevPageStyle) swotEl.setAttribute('style', prevPageStyle);
        return 1;
      }

      const headerHtml = header.outerHTML;
      const footerHtml = footer.outerHTML;
      const parent = swot.parentNode;
      const insertBefore = swot.nextSibling;
      swot.remove();

      let curCp: HTMLElement | null = null;
      let used = 0;
      let pageIdx = 0;
      let rowWrap: HTMLDivElement | null = null;

      const openPage = () => {
        const div = document.createElement('div');
        div.className = 'page report-page-swot report-page-swot--split';
        div.innerHTML =
          headerHtml + '<div class="content-page"></div>' + footerHtml;
        parent!.insertBefore(div, insertBefore);
        curCp = div.querySelector('.content-page') as HTMLElement;
        used = 0;
        rowWrap = null;
        if (pageIdx > 0) {
          const hEl = document.createElement('h3');
          hEl.innerHTML =
            'SWOT Analysis <span style="font-size:0.85em;font-weight:600;color:#666">(continued)</span>';
          curCp.appendChild(hEl);
          void curCp.offsetHeight;
          used = blockHeight(hEl);
        }
        pageIdx++;
      };

      for (let i = 0; i < units.length; i++) {
        const el = units[i];
        const h = heights[i];
        if (!curCp) openPage();
        if (used + h > maxBody && used > 0) {
          openPage();
        }
        if (el.classList.contains('c3-swot-row')) {
          if (!rowWrap) {
            rowWrap = document.createElement('div');
            rowWrap.className = 'c3-swot-dynamic';
            curCp!.appendChild(rowWrap);
          }
          rowWrap.appendChild(el);
        } else {
          rowWrap = null;
          curCp!.appendChild(el);
        }
        void curCp!.offsetHeight;
        used += h;
      }

      return pageIdx;
    });

    if (splitCount > 1) {
      this.logger.log(`SWOT section split into ${splitCount} PDF pages`);
    }
  }

  /**
   * Page 2 (highlights + chain of title + last transaction): when the chain table is
   * tall, `.page` overflow would clip "Last Transaction Details". Split like SWOT by
   * packing block units and individual `tbody tr` rows into Letter-sized sheets.
   */
  private async splitHighlightsCotPagesForPdf(page: Page): Promise<void> {
    const splitCount = await page.evaluate(() => {
      const marginY = (el: Element) => {
        const s = getComputedStyle(el);
        return (
          (parseFloat(s.marginTop) || 0) + (parseFloat(s.marginBottom) || 0)
        );
      };
      const blockHeight = (el: Element) => {
        return el.getBoundingClientRect().height + marginY(el);
      };

      const pages = document.querySelectorAll('.report-page-highlights-cot');
      if (pages.length === 0) return 0;
      if (pages.length > 1) return 0;
      const pageEl = pages[0] as HTMLElement;
      if (pageEl.getAttribute('data-highlights-cot-single') === '1') return 0;

      const header = pageEl.querySelector('.page-header');
      const footer = pageEl.querySelector('.page-footer');
      const content = pageEl.querySelector('.content-page');
      if (!header || !footer || !content) return 0;

      const LETTER_CSS_PX = 11 * 96;
      const contentEl = content as HTMLElement;
      const prevPageStyle = pageEl.getAttribute('style') || '';
      pageEl.style.height = 'auto';
      pageEl.style.minHeight = '0';
      pageEl.style.maxHeight = 'none';
      pageEl.style.overflow = 'visible';
      contentEl.style.maxHeight = 'none';
      contentEl.style.overflow = 'visible';
      void pageEl.offsetHeight;

      const headerH = header.getBoundingClientRect().height;
      const footerH = footer.getBoundingClientRect().height;
      const cs = getComputedStyle(contentEl);
      const padY =
        (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      const maxBody = (LETTER_CSS_PX - headerH - footerH - padY) * 0.97;

      type Unit =
        | { type: 'block'; node: HTMLElement }
        | { type: 'cot-tr'; tr: HTMLTableRowElement; theadHtml: string };

      const units: Unit[] = [];
      const heights: number[] = [];

      for (const ch of Array.from(contentEl.children)) {
        if (ch.tagName === 'BR') continue;
        const el = ch as HTMLElement;
        if (el.classList.contains('report-cot-chain-wrap')) {
          const table = el.querySelector('table');
          const thead = table?.querySelector('thead');
          const tbody = table?.querySelector('tbody');
          if (!table || !tbody) {
            units.push({ type: 'block', node: el });
            heights.push(blockHeight(el));
            continue;
          }
          const trList = Array.from(tbody.querySelectorAll('tr'));
          if (trList.length === 0) {
            units.push({ type: 'block', node: el });
            heights.push(blockHeight(el));
            continue;
          }
          const theadHtml = thead ? thead.outerHTML : '';
          for (const tr of trList) {
            units.push({
              type: 'cot-tr',
              tr,
              theadHtml,
            });
            heights.push(blockHeight(tr));
          }
        } else {
          units.push({ type: 'block', node: el });
          heights.push(blockHeight(el));
        }
      }

      for (const u of units) {
        if (u.type === 'block') u.node.remove();
        else u.tr.remove();
      }
      contentEl.replaceChildren();

      const total = heights.reduce((a, b) => a + b, 0);

      function rebuildSinglePage(children: Unit[]) {
        let i = 0;
        while (i < children.length) {
          const u = children[i];
          if (u.type === 'block') {
            contentEl.appendChild(u.node);
            i++;
          } else {
            const theadHtml = u.theadHtml;
            const rows: HTMLTableRowElement[] = [];
            while (
              i < children.length &&
              children[i].type === 'cot-tr' &&
              (children[i] as Extract<Unit, { type: 'cot-tr' }>).theadHtml ===
                theadHtml
            ) {
              rows.push((children[i] as Extract<Unit, { type: 'cot-tr' }>).tr);
              i++;
            }
            const wrap = document.createElement('div');
            wrap.className = 'report-cot-chain-wrap';
            const h3 = document.createElement('h3');
            h3.textContent = 'Chain of Title';
            wrap.appendChild(h3);
            const table = document.createElement('table');
            table.className = 'data-table report-cot-table';
            table.insertAdjacentHTML('beforeend', theadHtml);
            const tb = document.createElement('tbody');
            for (const tr of rows) tb.appendChild(tr);
            table.appendChild(tb);
            wrap.appendChild(table);
            contentEl.appendChild(wrap);
          }
        }
      }

      if (total <= maxBody) {
        rebuildSinglePage(units);
        pageEl.setAttribute('data-highlights-cot-single', '1');
        pageEl.classList.remove('report-page-highlights-cot--split');
        pageEl.removeAttribute('style');
        if (prevPageStyle) pageEl.setAttribute('style', prevPageStyle);
        return 1;
      }

      const headerHtml = header.outerHTML;
      const footerHtml = footer.outerHTML;
      const parent = pageEl.parentNode;
      const insertBefore = pageEl.nextSibling;
      pageEl.remove();

      let curCp: HTMLElement | null = null;
      let used = 0;
      let pageIdx = 0;
      let cotTableState: {
        theadHtml: string;
        tbody: HTMLTableSectionElement;
      } | null = null;

      const openPage = () => {
        const div = document.createElement('div');
        div.className =
          'page report-page-highlights-cot report-page-highlights-cot--split';
        div.innerHTML =
          headerHtml + '<div class="content-page"></div>' + footerHtml;
        parent!.insertBefore(div, insertBefore);
        curCp = div.querySelector('.content-page') as HTMLElement;
        used = 0;
        cotTableState = null;
        pageIdx++;
      };

      for (let i = 0; i < units.length; i++) {
        const u = units[i];
        const h = heights[i];
        if (!curCp) openPage();
        if (used + h > maxBody && used > 0) {
          cotTableState = null;
          openPage();
        }
        if (u.type === 'block') {
          curCp!.appendChild(u.node);
          void curCp!.offsetHeight;
          used += h;
        } else {
          let tbody: HTMLTableSectionElement;
          if (cotTableState && cotTableState.theadHtml === u.theadHtml) {
            tbody = cotTableState.tbody;
          } else {
            cotTableState = null;
            const wrap = document.createElement('div');
            wrap.className = 'report-cot-chain-wrap';
            const h3 = document.createElement('h3');
            h3.innerHTML =
              pageIdx > 1
                ? 'Chain of Title <span style="font-size:0.85em;font-weight:600;color:#666">(continued)</span>'
                : 'Chain of Title';
            wrap.appendChild(h3);
            const table = document.createElement('table');
            table.className = 'data-table report-cot-table';
            table.insertAdjacentHTML('beforeend', u.theadHtml);
            tbody = document.createElement('tbody');
            table.appendChild(tbody);
            wrap.appendChild(table);
            curCp!.appendChild(wrap);
            void wrap.offsetHeight;
            cotTableState = { theadHtml: u.theadHtml, tbody };
          }
          tbody.appendChild(u.tr);
          void curCp!.offsetHeight;
          used += h;
        }
      }

      return pageIdx;
    });

    if (splitCount > 1) {
      this.logger.log(
        `Highlights / chain-of-title section split into ${splitCount} pages`,
      );
    }
  }

  /**
   * Convert an HTML string to a PDF buffer.
   * @param html full HTML text (including <html>/<body>)
   * @param pdfOptions puppeteer PDF options (optional)
   */
  async htmlToPdf(
    html: string,
    pdfOptions?: Partial<PDFOptions>,
  ): Promise<Uint8Array<ArrayBufferLike>> {
    const browser = await this.ensureBrowser();
    this.logger.log('Browser Ensured');

    const page = await browser.newPage();
    try {
      this.logger.log('Loading up the page...');

      await page.setContent(html, {
        waitUntil: 'networkidle0',
        timeout: 300_000,
      });

      await page.evaluate(() => {
        const w = window as Window & {
          __landwiseRunAutoPageSplitter?: () => void;
          __landwiseApplyReportPageNumbers?: () => void;
        };
        w.__landwiseRunAutoPageSplitter?.();
        w.__landwiseApplyReportPageNumbers?.();
      });

      // await page.addStyleTag({
      //   content: PuppeteerPdfService.pdfSwotSplitPrintCss,
      // });

      this.logger.log('Page loaded, generating PDF...');

      const buffer = await page.pdf({
        printBackground: true,
        format: 'Letter',
        // margin: { top: '10mm', right: '10mm', bottom: '10mm', left: '10mm' },
        ...(pdfOptions ?? {}),
      } as PDFOptions);

      this.logger.log('PDF generation complete.');

      return buffer;
    } catch (err) {
      this.logger.error('Error generating PDF from HTML', err);
      throw err;
    } finally {
      await page.close();
      // await this.destroyBrowser(browser);
    }
  }

  /**
   * Convert a publicly reachable URL to PDF.
   * @param url page URL
   * @param pdfOptions puppeteer PDF options (optional)
   */
  async urlToPdf(
    url: string,
    pdfOptions?: Partial<PDFOptions>,
  ): Promise<Uint8Array<ArrayBufferLike>> {
    const browser = await this.ensureBrowser();
    const page = await browser.newPage();
    try {
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30_000 });
      const buffer = await page.pdf({
        printBackground: true,
        format: 'A4',
        ...(pdfOptions ?? {}),
      } as PDFOptions);
      return buffer;
    } finally {
      await page.close();
      // await this.destroyBrowser(browser);
    }
  }

  /**
   * Render a template file (handlebars) with the provided payload.
   * - `templateFilename` can be an absolute path or relative to the project's `templates` directory.
   * - `payload` is the object used to replace placeholders in the template.
   *
   * Returns rendered HTML string.
   */
  async renderTemplateFile(
    templateFilePath: string,
    payload: Record<string, any> = {},
  ): Promise<string> {
    // allow absolute path or resolve relative to ./templates
    const absolutePath = path.isAbsolute(templateFilePath)
      ? templateFilePath
      : path.join(process.cwd(), templateFilePath);

    let contents: string;
    try {
      contents = await fsPromises.readFile(absolutePath, {
        encoding: 'utf-8',
      });
    } catch (err) {
      this.logger.error(`Template file not found: tried "${absolutePath}"`);
      throw err; // original error
    }

    // Compile and render with Handlebars
    handlebars.registerHelper('json', function (context) {
      return JSON.stringify(context);
    });
    const template = handlebars.compile(contents);
    const rendered = template(payload);
    return await this.applyReportPageSplitsToRenderedHtml(rendered);
  }

  /**
   * Loads rendered HTML in Chromium and applies layout fixes for oversized sections:
   * SWOT and highlights + chain of title. Zoneomics sections split in `htmlToPdf` via
   * `__landwiseRunAutoPageSplitter` in the report template.
   */
  private async applyReportPageSplitsToRenderedHtml(
    html: string,
  ): Promise<string> {
    const needsSwot = html.includes('report-page-swot');
    const needsHlCot = html.includes('report-page-highlights-cot');
    if (!needsSwot && !needsHlCot) {
      return html;
    }

    const browser = await this.ensureBrowser();
    const page = await browser.newPage();
    try {
      await page.setContent(html, {
        waitUntil: 'networkidle0',
        timeout: 300_000,
      });
      if (needsSwot) await this.splitSwotPagesForPdf(page);
      if (needsHlCot) await this.splitHighlightsCotPagesForPdf(page);
      return await page.content();
    } catch (err) {
      this.logger.error(
        'Report page split failed; returning Handlebars output without split',
        err,
      );
      return html;
    } finally {
      await page.close();
    }
  }

  /**
   * Convenience: render a handlebars template file and convert it to PDF.
   * @param templateFilePath filename (absolute path or relative to ./templates)
   * @param templateParams object used to replace handlebars placeholders
   * @param pdfOptions puppeteer PDF options (optional)
   */
  async templateFileToPdf(
    templateFilePath: string,
    templateParams: Record<string, any> = {},
    pdfOptions?: Partial<PDFOptions>,
  ): Promise<Uint8Array<ArrayBufferLike>> {
    const html = await this.renderTemplateFile(
      templateFilePath,
      templateParams,
    );
    return await this.htmlToPdf(html, pdfOptions);
  }

  /**
   * Ensure browser instance is launched. Reuses single instance.
   */
  private async ensureBrowser(): Promise<Browser> {
    if (this.browser && this.browser.connected) return this.browser;

    // Clean up stale browser reference if the connection was lost
    if (this.browser) {
      await this.destroyBrowser(this.browser);
      this.browser = null;
    }

    const launchOptions: any = {
      ...this.defaultLaunchOptions,
      headless: true,
    };

    try {
      this.logger.log(
        'Local Chromium not found; launching bundled puppeteer Chromium',
      );

      const defaultPuppeteerPath = puppeteer.executablePath();
      this.logger.log(
        `Default puppeteer executablePath: ${defaultPuppeteerPath}`,
      );
      this.browser = await puppeteer.launch(launchOptions);
      // var browser = await puppeteer.launch(launchOptions);
      this.logger.log('Browser Launched');
    } catch (err) {
      this.logger.error(
        'No local Chromium found and "puppeteer" package is not installed. Install puppeteer or place chromium binary under .local-chromium.',
      );
      throw err;
    }

    return this.browser;
    // return browser;
  }

  async destroyBrowser(browser: Browser | null) {
    if (browser) {
      try {
        await browser.close();
      } catch {
        // ignore
      }
      browser = null;
    }
  }

  async onModuleDestroy() {
    await this.destroyBrowser(this.browser);
    this.browser = null;
  }
}
