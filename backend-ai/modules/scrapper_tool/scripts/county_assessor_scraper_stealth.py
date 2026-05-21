"""
County Assessor Data Scraper - STEALTH VERSION
Includes anti-bot detection measures with random browsing behavior
"""

from dataclasses import dataclass, field
import time
import json
import random
import subprocess
import platform
import undetected_chromedriver as uc
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select
from selenium.webdriver.common.action_chains import ActionChains
from typing import Dict, Any, Optional, List
from seleniumbase import SB
from modules.scrapper_tool.washington_response import (
    BuildingDataDTO,
    DeedTransferDTO,
    LandDTO,
    MarketAndAssessedValuesDTO,
    OutbuildingItemDTO,
    PropertyInfoDTO,
    PropertyOwnerDTO,
    ReappraisalValueDTO,
    WashingtonScrapedDataDTO,
    StructureDetailsDTO,
    TaxesDTO,
)


class CountyAssessorScraperStealth:
    """Selenium-based scraper with advanced anti-bot detection"""

    def __init__(
        self, headless: bool = False, timeout: int = 30, chrome_binary_path: str = None
    ):
        """
        Initialize the scraper

        Args:
            headless: Run browser in headless mode if True (not recommended for stealth)
            timeout: Timeout in seconds for element waits (default: 30)
            chrome_binary_path: Path to Chrome binary (optional, uses backend-core puppeteer cache)
        """
        self.driver = None
        self.headless = headless
        self.timeout = timeout
        self.chrome_binary_path = chrome_binary_path
        self.data = WashingtonScrapedDataDTO()

        # Random browsing sites to appear more human (including real estate sites)
        self.decoy_sites = [
            "https://www.google.com",
            "https://www.bing.com",
            "https://www.zillow.com",
            "https://www.realtor.com",
            "https://www.redfin.com",
            "https://www.trulia.com",
        ]

    def _kill_zombie_browsers(self):
        """Kill any orphan Chrome/Chromedriver processes left from previous runs"""
        if platform.system() != "Linux":
            return
        for proc_name in ["chrome", "chromedriver"]:
            try:
                subprocess.run(
                    ["pkill", "-f", proc_name],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=5,
                )
            except Exception:
                pass
        # Give OS a moment to release resources
        time.sleep(1)

    def initialize(self):
        """Initialize undetected Chrome with anti-bot measures"""
        print("\n" + "=" * 80)
        print("INITIALIZING STEALTH BROWSER")
        print("=" * 80)

        self._kill_zombie_browsers()

        # Build SB kwargs - use custom Chrome binary if provided
        sb_kwargs = dict(
            uc=True,
            headless2=self.headless,
            chromium_arg="--no-sandbox,--disable-dev-shm-usage,--disable-gpu",
        )
        if self.chrome_binary_path:
            sb_kwargs["binary_location"] = self.chrome_binary_path
            print(f"✓ Using Chrome binary: {self.chrome_binary_path}")

        # Use undetected-chromedriver with advanced options
        # headless2 uses Chrome's new headless mode, more reliable with uc on servers
        # no-sandbox and disable-dev-shm-usage are required for Linux server environments
        self.sb_context = SB(**sb_kwargs)

        # We manually enter the context to keep it alive
        self.driver = self.sb_context.__enter__()

        # Tells the driver: "If you can't find a button immediately, don't crash. Wait up to 30 seconds for it to appear."
        self.driver.timeout = self.timeout
        # If a website is slow (or the VPN is lagging), this prevents the script from hanging forever.
        self.driver.page_load_timeout = self.timeout * 2

        mode = "headless" if self.headless else "headed"
        print(f"✓ Browser initialized in {mode} mode with stealth options")
        print("=" * 80 + "\n")

    def close(self):
        """Close browser and cleanup"""
        try:
            if hasattr(self, "sb_context") and self.sb_context:
                self.sb_context.__exit__(None, None, None)
        except Exception as e:
            print(f"Warning: error during browser cleanup: {e}")
        finally:
            self.driver = None
            self.sb_context = None
            # Force-kill any remaining Chrome processes on Linux
            self._kill_zombie_browsers()

    # ============================================================================
    # ANTI-BOT BEHAVIOR METHODS
    # ============================================================================

    def _human_delay(self, min_sec: float = 0.5, max_sec: float = 2.0):
        """Add random human-like delay"""
        delay = random.uniform(min_sec, max_sec)
        time.sleep(delay)

    def _human_mouse_move(self, element):
        """Move mouse to element in a human-like way"""
        try:
            actions = ActionChains(self.driver)
            # Move with slight randomness
            actions.move_to_element_with_offset(
                element, random.randint(-5, 5), random.randint(-5, 5)
            )
            actions.perform()
            self._human_delay(0.1, 0.3)
        except:
            pass

    def _simulate_reading(self, min_sec: float = 2.0, max_sec: float = 5.0):
        """Simulate human reading time"""
        read_time = random.uniform(min_sec, max_sec)
        print(f"  → Simulating reading ({read_time:.1f}s)...")
        time.sleep(read_time)

    def _random_scroll(self):
        """Perform random scrolling"""
        try:
            # Scroll down
            scroll_down = random.randint(300, 800)
            self.driver.execute_script(f"window.scrollBy(0, {scroll_down});")
            self._human_delay(2, 3)

            # Sometimes scroll back up
            if random.random() > 0.5:
                scroll_up = random.randint(100, 300)
                self.driver.execute_script(
                    f"window.scrollBy(0, -{scroll_up});")
                self._human_delay(2, 3)
        except:
            pass

    def _random_mouse_movements(self):
        """Perform random mouse movements"""
        try:
            actions = ActionChains(self.driver)
            for _ in range(random.randint(2, 4)):
                x_offset = random.randint(-200, 200)
                y_offset = random.randint(-200, 200)
                actions.move_by_offset(x_offset, y_offset)
                actions.perform()
                self._human_delay(2, 3)
        except:
            pass

    def browse_random_sites(self, num_sites: int = 2):
        """
        Visit random websites before scraping to establish human browsing pattern

        Args:
            num_sites: Number of random sites to visit (default: 2)
        """
        print("\n" + "=" * 80)
        print("ANTI-BOT MEASURE: Random Browsing")
        print("=" * 80)
        print(
            f"\n📍 Visiting {num_sites} random sites to establish human browsing pattern...\n"
        )

        # the random.sample method takes your array as the first param and the number of unique items you want as the
        # 2nd param. now what the below code does is takes a number from you that how many sites should we visit and then
        # just to ensure that we dont run into the outOfBounds error we put the min method to find out which one is lesser
        # among the actual length of the array and the number passed by the user so that if the user passes 10 and the
        # array is of length 6 then we visit all 6 sites instead of 10 because 10 webs does not even exist.
        # so sites to visit is just an array of the webs we want to visit.
        sites_to_visit = random.sample(
            self.decoy_sites, min(num_sites, len(self.decoy_sites))
        )

        for i, site in enumerate(sites_to_visit, 1):
            try:
                print(f"[{i}/{num_sites}] 🌐 Navigating to: {site}")
                self.driver.open(site)
                self._human_delay(1, 2)

                # Simulate human behavior
                print(f"  → Scrolling page...")
                self._random_scroll()

                print(f"  → Moving mouse randomly...")
                self._random_mouse_movements()

                # Simulate reading
                self._simulate_reading(2, 4)

                # Sometimes click a random element
                # ill create this a seperate helper method.
                # however this method only works if it finds 6 or over 6 clickable  html a or link elements.
                if random.random() > 0.6:
                    try:
                        clickable = self.driver.assert_elements("a")
                        if clickable:
                            # this line just means create an array visible[] and add item in the visible array only if
                            # that item from the clickable array has property is_displayed==true.
                            visible = [
                                item for item in clickable if item.is_displayed()
                            ]
                            if visible and len(visible) > 5:
                                target = random.choice(
                                    visible[1:6])  # Avoid first link
                                print(f"  → Clicking random link...")
                                self._human_mouse_move(target)
                                target.click()
                                self._human_delay(1, 3)
                                # Go back
                                self.driver.back()
                                self._human_delay(1, 2)
                    except:
                        pass

                print(f"  ✓ Completed visit to {site}\n")

            except Exception as e:
                print(f"  ⚠ Error visiting {site}: {str(e)}\n")
                continue

        print("✓ Random browsing complete - now appearing more human!")
        print("=" * 80 + "\n")

    # ============================================================================
    # WASHINGTON COUNTY SCRAPER
    # ============================================================================

    def scrape_washington_county(
        self, parcel_number: str, enable_random_browsing: bool = False
    ) -> Dict[str, Any]:
        """
        Scrape Washington County with optional anti-bot measures

        Args:
            parcel_number: The parcel number to search
            enable_random_browsing: Visit random sites first (default: False)
        """
        print(f"\n{'='*80}")
        print(f"WASHINGTON COUNTY - Scraping Parcel: {parcel_number}")
        print(f"{'='*80}\n")
        # Reset DTO for each new scrape request.
        self.data = WashingtonScrapedDataDTO()

        # Optional: Browse random sites first
        # if enable_random_browsing:
        # self.browse_random_sites(num_sites=random.randint(1, 2))

        try:
            url = "https://www.actdatascout.com/RealProperty/Arkansas/Washington"
            
            
            print(
                f"Step 1: Navigating to Washington County Assessor...")
            self.driver.open(url)
            try:
                self.driver.wait_for_element("#rpparcel-tab", timeout=45)
                
            except Exception:
                raise Exception(
                    f"#rpparcel-tab not found after (45 seconds)"
                )
        
            print("Step 2: Clicking Parcel tab...")
            self.driver.scroll_to("#rpparcel-tab")
            self._human_delay(0.5, 1)
            self.driver.slow_click("#rpparcel-tab")
            # self._human_delay(1, 2)

            print(f"Step 3: Entering parcel number: {parcel_number}")
            self.driver.slow_click("#ParcelNumber")

            # Type with human-like delays
            for char in parcel_number:
                self.driver.press_keys("#ParcelNumber", char)
                time.sleep(random.uniform(0.05, 0.15))
            # self._human_delay(2, 3)

            self.driver.wait_for_element("#RPParcelSubmit", timeout=30)
            print("Step 3: Clicking Search...")
            self.driver.slow_click("#RPParcelSubmit")
            self._human_delay(2, 4)

            print("Step 4: Waiting for search results...")
            # Wait for either a result row or a "no records" message
            
            try:
                self.driver.wait_for_element(
                    'form[action="/RealProperty/ParcelView"] button', timeout=30
                )
                
            except Exception:
                # Check if the page shows "no records" or similar
                page_text = self.driver.get_page_source().lower()
                if "no records" in page_text or "no results" in page_text or "0 records" in page_text:
                    raise Exception(
                        f"No records found for parcel {parcel_number} in Washington County"
                    )
                    

            self._human_delay(3, 4)
            sourceUrl = self.driver.get_current_url()

            print("Step 5: Clicking View button...")
            self.driver.slow_click(
                'form[action="/RealProperty/ParcelView"] button')
            # self._human_delay(3, 5)

            print("Step 6: Scraping data...")
            self._human_delay(2, 4)
            data = self._scrape_washington_detail()

            print(f"\n{'='*80}")
            print("✓ WASHINGTON COUNTY - Complete!")
            print(f"{'='*80}\n")

            return data, sourceUrl

        except Exception as e:
            print(f"✗ Error: {str(e)}")
            raise

    @staticmethod
    def _washington_panel_title(panel) -> str:
        """Title for a parcel card block: new layout uses panel h2; legacy uses <section aria-label>."""
        aria = (panel.get_attribute("aria-label") or "").strip()
        if aria:
            return aria
        for sel in (
            "h2.panel-heading.panel-title",
            "h2.panel-title.panel-heading",
            "h2.panel-title",
        ):
            el = panel.query_selector(sel)
            if el:
                text = el.text.strip()
                if text:
                    return text
        counter = panel.query_selector("#commercialCardCounter")
        if counter:
            text = counter.text.strip()
            if text:
                return text
        return ""

    def _scrape_washington_detail(self) -> Dict[str, Any]:
        """Extract Washington County data"""
        try:
            # query selector all doesnt exist in SB itself but once you have stored a table in a variable
            # then you cant do find_elements etc on its inner content because tables are CDP something
            # table element is of type CDP or something so we gotta do query selector all on its children or inner content
            self.driver.wait_for_element("#printArea", timeout=45)
            # whole_html_data = self.driver.find_element(
            #     By.CSS_SELECTOR, "div.col-sm-12.parcelCardPanel").get_attribute("outerHTML")
            # data["raw_html"] = whole_html_data
            # return data

            # here we were earlier finding all tables on the page and then running one single dynamic extract table data method on each table
            # gonna comment this out because now we are going to select all sections and then loop over them and then running their own extract table methods.
            # tables = self.driver.find_elements(By.CSS_SELECTOR, "table")
            # for table in tables:
            #     table_data = self._extract_table(table)
            #     if table_data:
            #         data["tables"].append(table_data)

            # New actdatascout layout: blocks are div.panel.panel-generic under #printArea (no <section>).
            # Fall back to <section aria-label> if present (older pages).
            blocks = self.driver.find_elements(
                By.CSS_SELECTOR, "#printArea div.panel.panel-generic"
            )
            if not blocks:
                blocks = self.driver.find_elements(By.CSS_SELECTOR, "section")

            for section in blocks:
                section_name = self._washington_panel_title(section)
                print(f"{section_name}")
                if not section_name:
                    continue
                sectionName = section_name.strip().lower()
                if sectionName in ("header links", "header info"):
                    continue
                try:
                    if "property owner" in sectionName:
                        self._extract_property_owner(section)
                    elif "property information" in sectionName or sectionName == "property info":
                        self._extract_property_info(section)
                    elif "extended legal" in sectionName:
                        self._extract_extended_legal(section)
                    elif "estimated taxes" in sectionName or (
                        "taxes" in sectionName and "reappraisal" not in sectionName
                    ):
                        self._extract_taxes(section)
                    elif "market and assessed" in sectionName:
                        self._extract_market_and_assessed_values(section)
                    elif "commercial" in sectionName and "card" in sectionName:
                        self._extract_commercial_card(section)
                    elif "reappraisal" in sectionName:
                        self._extract_reappraisal_value_history(section)
                    elif sectionName == "land":
                        self._extract_land(section)
                    elif "deed transfer" in sectionName:
                        self._extract_deed_transfers(section)
                except Exception as section_err:
                    print(f"Section parse error ({section_name}): {section_err}")

        except Exception as e:
            print(f"Washington detail parse error: {e}")
            raise Exception(f"Washington detail parse error: {e}")
        return self.data

    # HERE WE WILL EXTRACT TABLE DATA OF PROPERTY OWNER SECTION
    def _extract_property_owner(self, section):
        # Initialize our DTO
        owner_info = PropertyOwnerDTO()

        table = section.query_selector("table")

        if not table:
            return

        # print(f"property_owner table: {table}")
        rows = table.query_selector_all("tr")

        for row in rows:
            header_cells = row.query_selector_all("th")
            value_cells = row.query_selector_all("td")
            if not header_cells or not value_cells:
                continue

            # Get the label (Name, Mailing Address, etc.)
            label = header_cells[0].text.strip().lower()
            # Get the value
            value = value_cells[0].text.strip()

            # Here just checking if row header is correct so that we can map to the exact same key in the dto
            if "name" in label:
                owner_info.name = value
            elif "mailing address" in label:
                owner_info.mailing_address = value
            elif "type" in label:
                owner_info.owner_type = value
            elif "tax district" in label:
                owner_info.tax_district = value
            elif "millage rate" in label:
                owner_info.millage_rate = value
            # HOWEVER THIS BLOCK IS PROBABLY NEVER GONNA EXECUTE
            else:
                owner_info.extra_fields[label] = value

        # print(f"{owner_info}")
        # print(f"{self.data.property_owner}")
        # Save it to your main data object
        self.data.property_owner = owner_info

    def _extract_property_info(self, section):
        property_info = PropertyInfoDTO()

        table = section.query_selector("table")
        if not table:
            return

        rows = table.query_selector_all("tr")

        for row in rows:
            header_cells = row.query_selector_all("th")
            value_cells = row.query_selector_all("td")
            if not header_cells or not value_cells:
                continue

            label = header_cells[0].text.strip().lower()
            value = value_cells[0].text.strip()

            if "physical address" in label:
                property_info.physical_address = value
            elif "subdivision" in label:
                property_info.subdivision = value
            elif "block/lot" in label:
                property_info.block_lot = value
            elif "s-t-r" in label:
                property_info.s_t_r = value
            elif "size (acres)" in label:
                property_info.size_acres = value
            elif "legal" in label:
                if value == "See  Extended Legal":
                    continue
                else:
                    property_info.legal = value
            else:
                property_info.extra_fields[label] = value

        self.data.property_info = property_info

    def _extract_extended_legal(self, section):
        table = section.query_selector("table")
        if not table:
            return

        rows = table.query_selector_all("tr")
        if not rows:
            return

        value_cells = rows[0].query_selector_all("td")
        if not value_cells:
            return

        legal_text = value_cells[0].text.strip()
        if not legal_text:
            return

        self.data.property_info.legal = legal_text

    def _extract_taxes(self, section):
        taxes = TaxesDTO()

        note_el = section.query_selector("span#tax-note")
        if not note_el:
            note_el = section.query_selector('span[role="note"]')
        if not note_el:
            note_el = section.query_selector("span.panel-note")
        if note_el:
            taxes.note = note_el.text.strip()

        table = section.query_selector("table")
        if not table:
            return

        rows = table.query_selector_all("tr")

        for row in rows:
            header_cells = row.query_selector_all("th")
            value_cells = row.query_selector_all("td")
            if not header_cells or not value_cells:
                continue

            label = header_cells[0].text.strip().lower()
            value = value_cells[0].text.strip()

            if "homestead credit" in label:
                taxes.homestead_credit = value
            elif "estimated taxes" in label:
                taxes.estimated_taxes = value
            else:
                taxes.extra_fields[label] = value

        self.data.taxes = taxes

    def _extract_market_and_assessed_values(self, section):
        # Initialize our DTO
        market_and_assessed_value = MarketAndAssessedValuesDTO()

        table = section.query_selector("table")

        if not table:
            return

        rows = table.query_selector_all("tr")

        for row in rows:
            header_cells = row.query_selector_all("th")
            value_cells = row.query_selector_all("td")
            if not header_cells or not value_cells:
                continue

            label = header_cells[0].text.strip().lower()
            cells = [cell.text.strip() for cell in value_cells]

            for i, cell in enumerate(cells):

                # FOR LAND
                if "land" in label and i == 0:
                    market_and_assessed_value.land.estimated_market_value = cell

                elif "land" in label and i == 1:
                    market_and_assessed_value.land.full_accessed_20_percent_market_value = (
                        cell
                    )

                elif "land" in label and i == 2:
                    market_and_assessed_value.land.taxable_value = cell

                # FOR BUILDING
                elif "building" in label and i == 0:
                    market_and_assessed_value.building.estimated_market_value = cell

                elif "building" in label and i == 1:
                    market_and_assessed_value.building.full_accessed_20_percent_market_value = (
                        cell
                    )

                elif "building" in label and i == 2:
                    market_and_assessed_value.building.taxable_value = cell

                # FOR TOTAL
                elif "total" in label and i == 0:
                    market_and_assessed_value.total.estimated_market_value = cell

                elif "total" in label and i == 1:
                    market_and_assessed_value.total.full_accessed_20_percent_market_value = (
                        cell
                    )

                elif "total" in label and i == 2:
                    market_and_assessed_value.total.taxable_value = cell

        # Save it to your main data object
        self.data.market_and_assessed_values = market_and_assessed_value

    def _extract_commercial_card(self, section):
        main_panel = section.query_selector(".panel-commercialMain")
        if main_panel:
            self.data.structure_details = self._extract_structure_details(
                main_panel)

        tab_pane = section.query_selector(".tab-pane")
        if tab_pane:
            self.data.building_data = self._extract_building_data(tab_pane)

        sub_panels = section.query_selector_all(".panel-commercialSub")
        for panel in sub_panels:
            heading = panel.query_selector("h3")
            if heading and "outbuilding" in heading.text.strip().lower():
                self.data.outbuildings_and_yard_improvements = (
                    self._extract_outbuildings(panel)
                )
                break

    def _extract_outbuildings(self, panel):
        outbuildings = []

        table = panel.query_selector("table")
        if not table:
            return outbuildings

        rows = table.query_selector_all("tbody tr")
        for row in rows:
            tds = row.query_selector_all("td")
            if len(tds) >= 6:
                ob = OutbuildingItemDTO(
                    item=tds[0].text.strip(),
                    type=tds[1].text.strip(),
                    size_dim=tds[2].text.strip(),
                    unit_multi=tds[3].text.strip(),
                    quality=tds[4].text.strip(),
                    age=tds[5].text.strip(),
                )
                outbuildings.append(ob)

        return outbuildings

    def _extract_reappraisal_value_history(self, section):
        history = []

        table = section.query_selector("table")
        if not table:
            return

        rows = table.query_selector_all("tbody tr")
        for row in rows:
            tds = row.query_selector_all("td")
            if len(tds) >= 3:
                entry = ReappraisalValueDTO(
                    tax_year=tds[0].text.strip(),
                    total_value=tds[1].text.strip(),
                    total_assessed=tds[2].text.strip(),
                )
                history.append(entry)

        self.data.reappraisal_value_history = history

    def _extract_land(self, section):
        land = LandDTO()

        table = section.query_selector("table")
        if not table:
            return

        rows = table.query_selector_all("tbody tr")
        for row in rows:
            ths = row.query_selector_all("th")
            if ths and "total" in ths[0].text.strip().lower():
                continue

            tds = row.query_selector_all("td")
            if len(tds) >= 3:
                land.land_use = tds[0].text.strip()
                land.size = f"{tds[1].text.strip()} {tds[2].text.strip()}"
            elif len(tds) >= 2:
                land.land_use = tds[0].text.strip()
                land.size = tds[1].text.strip()

        self.data.land = land

    def _extract_deed_transfers(self, section):
        transfers = []

        table = section.query_selector("table")
        if not table:
            return

        rows = table.query_selector_all("tbody tr")
        for row in rows:
            tds = row.query_selector_all("td")
            # New layout inserts File Date column after Deed Date (11+ data cells).
            if len(tds) >= 11:
                deed = DeedTransferDTO(
                    deed_date=tds[1].text.strip(),
                    book=tds[3].text.strip(),
                    page=tds[4].text.strip(),
                    deed_type=tds[5].text.strip(),
                    stamps=tds[6].text.strip(),
                    est_sale=tds[7].text.strip(),
                    grantee=tds[8].text.strip(),
                    code=tds[9].text.strip(),
                    type=tds[10].text.strip(),
                )
                transfers.append(deed)
            elif len(tds) >= 10:
                deed = DeedTransferDTO(
                    deed_date=tds[1].text.strip(),
                    book=tds[2].text.strip(),
                    page=tds[3].text.strip(),
                    deed_type=tds[4].text.strip(),
                    stamps=tds[5].text.strip(),
                    est_sale=tds[6].text.strip(),
                    grantee=tds[7].text.strip(),
                    code=tds[8].text.strip(),
                    type=tds[9].text.strip(),
                )
                transfers.append(deed)

        self.data.deed_transfers = transfers

    def _extract_structure_details(self, panel):
        details = StructureDetailsDTO()

        table = panel.query_selector("table")
        if not table:
            return details

        rows = table.query_selector_all("tr")
        for row in rows:
            ths = row.query_selector_all("th")
            tds = row.query_selector_all("td")

            for j, th in enumerate(ths):
                if j >= len(tds):
                    continue
                label = th.text.strip().lower()
                value = tds[j].text.strip()

                if "business name" in label:
                    details.business_name = value
                elif "number of units" in label:
                    details.number_of_units = value
                elif "total floor area" in label:
                    details.total_floor_area = value
                elif "site work" in label:
                    details.site_work = value
                elif "floor cover" in label:
                    details.floor_cover = value
                elif "foundation" in label:
                    details.foundation = value
                elif "ceilings" in label:
                    details.ceilings = value
                elif "floor structure" in label:
                    details.floor_structure = value
                elif "interior finish" in label:
                    details.interior_finish = value
                elif "structure frame" in label:
                    details.structure_frame = value
                elif "insulation" in label:
                    details.insulation = value
                elif "exterior walls" in label:
                    details.exterior_walls = value
                elif "appliances" in label:
                    details.appliances = value
                elif "ext. wall load" in label:
                    details.ext_wall_load = value
                elif "plumbing" in label:
                    details.plumbing = value
                elif "roof structure" in label:
                    details.roof_structure = value
                elif "electrical" in label:
                    details.electrical = value
                elif "roof cover" in label:
                    details.roof_cover = value
                elif "misc" in label:
                    details.misc = value
                else:
                    details.extra_fields[label] = value

        return details

    def _extract_building_data(self, pane):
        building = BuildingDataDTO()

        tables = pane.query_selector_all("table")

        # Table 1: General info (Age/YC, Condition, etc.) — header-based table
        if len(tables) >= 1:
            thead_row = tables[0].query_selector("thead tr")
            tbody_row = tables[0].query_selector("tbody tr")
            if thead_row and tbody_row:
                headers = [
                    th.text.strip().lower() for th in thead_row.query_selector_all("th")
                ]
                cells = [td.text.strip()
                         for td in tbody_row.query_selector_all("td")]
                for i, header in enumerate(headers):
                    if i >= len(cells):
                        break
                    if "effective age" in header:
                        building.effective_age = cells[i]
                    elif "age" in header:
                        building.age_yc = cells[i]
                    elif "condition" in header:
                        building.condition = cells[i]
                    elif "stories" in header:
                        building.stories = cells[i]
                    elif "grade" in header:
                        building.grade = cells[i]
                    else:
                        building.extra_fields[header] = cells[i]

        # Table 2: Detail info (Avg Floor Area, Common Wall, etc.) — dual-column key-value rows
        if len(tables) >= 2:
            rows = tables[1].query_selector_all("tr")
            for row in rows:
                ths = row.query_selector_all("th")
                tds = row.query_selector_all("td")
                for j, th in enumerate(ths):
                    if j >= len(tds):
                        continue
                    label = th.text.strip().lower()
                    value = tds[j].text.strip()
                    if "avg floor area" in label:
                        building.avg_floor_area = value
                    elif "common wall" in label:
                        building.common_wall = value
                    elif "avg perimeter" in label:
                        building.avg_perimeter = value
                    elif "total floor area" in label:
                        building.total_floor_area = value
                    elif "no. floors" in label:
                        building.no_floors = value
                    elif "total height" in label:
                        building.total_height = value
                    elif "avg floor height" in label:
                        building.avg_floor_height = value
                    elif "unit multiplier" in label:
                        building.unit_multiplier = value
                    else:
                        building.extra_fields[label] = value

        # Table 3: Occupancy (Primary / Secondary rows)
        if len(tables) >= 3:
            occ_rows = tables[2].query_selector_all("tbody tr")
            for row in occ_rows:
                th = row.query_selector("th")
                tds = row.query_selector_all("td")
                if th and len(tds) >= 2:
                    row_type = th.text.strip().lower()
                    if "primary" in row_type:
                        building.primary_occupancy = tds[0].text.strip()
                        building.primary_heating_cooling = tds[1].text.strip()
                    elif "secondary" in row_type:
                        building.secondary_occupancy = tds[0].text.strip()
                        building.secondary_heating_cooling = tds[1].text.strip(
                        )

        return building

    def _extract_table(self, table):
        table_data = {"headers": [], "rows": []}

        try:
            rows = table.query_selector_all("tr")

            for row in rows:
                headers = row.query_selector_all("th")
                if headers:
                    header_texts = [h.text.strip()
                                    for h in headers if h.text.strip()]
                    if header_texts:
                        for header_text in header_texts:
                            table_data["headers"].append(header_text)

            for row in rows:
                cells = row.query_selector_all("td")
                if cells:
                    cell_texts = [c.text.strip()
                                  for c in cells if c.text.strip()]
                    if cell_texts:
                        for cell_text in cell_texts:
                            table_data["rows"].append(cell_text)

        except:
            pass

        return table_data if (table_data["headers"] or table_data["rows"]) else None
