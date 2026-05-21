"""
County Assessor Data Scraper - STEALTH VERSION
Includes anti-bot detection measures with random browsing behavior
"""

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

from modules.scrapper_tool.benton_response import (
    AdditiveItemsDTO,
    BasicInfoDTO,
    BentonScrapedDataDTO,
    LandDivisionsDTO,
    OutbuildingsAndYardImprovementsDTO,
    ResidentialImprovementDTO,
    SalesHistoryDTO,
    ValuationInformationDTO,
)


class BentonScraperStealth:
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
        self.data = BentonScrapedDataDTO()

        # Random browsing sites to appear more human (including real estate sites)
        self.decoy_sites = [
            "https://www.google.com",
            "https://www.bing.com",
            "https://www.zillow.com",
            "https://www.realtor.com",
            "https://www.redfin.com",
            "https://www.trulia.com",
        ]

    def initialize(self):
        """Initialize undetected Chrome with anti-bot measures"""
        print("\n" + "=" * 80)
        print("INITIALIZING STEALTH BROWSER")
        print("=" * 80)

        # options = uc.ChromeOptions()

        # # headless means the browser doesnt open the script runs behind the scenes which is less secure.
        # if self.headless:
        #     options.add_argument("--headless")
        #     print("⚠ Running in headless mode (less stealthy)")

        # # Anti-detection options
        # # Blink is chrome engine we are just telling it to disable the AutomationControlled flag.
        # options.add_argument("--disable-blink-features=AutomationControlled")
        # # rest of these are options so that script doesnt crash on linux etc environments
        # options.add_argument("--disable-dev-shm-usage")
        # options.add_argument("--no-sandbox")
        # options.add_argument("--window-size=1920,1080")
        # options.add_argument("--start-maximized")
        # options.add_argument("--disable-infobars")
        # options.add_argument("--disable-extensions")

        # # Randomize user agent because When you visit a site, you send a "User-Agent" string
        # # (e.g., "I am Chrome 120 on Windows"). Bots often have weird versions.
        # # This code picks a random real-looking string so you don't look the same every time.
        # user_agents = [
        #     "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        #     "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
        #     "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        #     "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        # ]
        # selected_ua = random.choice(user_agents)
        # options.add_argument(f"user-agent={selected_ua}")

        # print(f"✓ Using randomized user agent")
        # print(f"✓ Anti-bot flags disabled")

        self._kill_zombie_browsers()

        # Build SB kwargs - use custom Chrome binary if provided
        sb_kwargs = dict(
            uc=True,
            headless2=False,
            chromium_arg="--no-sandbox,--disable-dev-shm-usage,--disable-gpu",
            xvfb=True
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
        # generates a random number between the range 0.5 and 2.0 probably like 1 or 1.5
        delay = random.uniform(min_sec, max_sec)
        # delays the code from moving to the next line
        time.sleep(delay)

    def _human_mouse_move(self, element):
        """Move mouse to element in a human-like way"""
        try:
            # ActionChains class from selenium allows low-level user interactions such as mouse movements,
            # button actions (like clicks and double-clicks), and keyboard presses it has builtin methods like
            # Move_to_element_with_offset
            actions = ActionChains(self.driver)
            # Move to the element but not in the exact center of it but a little left or right or up or down
            # but within the element boundaries so dont worry if its a button we just randomize the x and y from the
            # exact center of the button so that we dont always click in the center of the button so if button
            # is at 450,280 then by randomizing we can get 452,284 or (448, 213)
            actions.move_to_element_with_offset(
                element, random.randint(-5, 5), random.randint(-5, 5)
            )
            actions.perform()
            self._human_delay(0.1, 0.3)
        except:
            pass

    # works literally in the same way as the _self.human_delay method
    def _simulate_reading(self, min_sec: float = 2.0, max_sec: float = 5.0):
        """Simulate human reading time"""
        read_time = random.uniform(min_sec, max_sec)
        print(f"  → Simulating reading ({read_time:.1f}s)...")
        time.sleep(read_time)

    # know that scroll functions are always marked as isTrusted:false by the browser's security engines.
    # no matter if you use actionChains.scroll_by_amount(x,y) or window.scrollBy(x,y)
    # the reason why we are using window.scrollBy is that its a little random unlike actionChains which is very mathematically
    # perfect every time.
    def _random_scroll(self):
        """Perform random scrolling"""
        try:
            # Scroll down randomly between 300px and 800px
            scroll_down = random.randint(300, 800)
            self.driver.execute_script(f"window.scrollBy(0, {scroll_down});")
            self._human_delay(0.5, 1.5)

            # Sometimes scroll back up also the range of random.random method is 0-1
            if random.random() > 0.5:
                scroll_up = random.randint(100, 300)
                self.driver.execute_script(
                    f"window.scrollBy(0, -{scroll_up});")
                self._human_delay(0.3, 0.8)
        except:
            pass

    def _random_mouse_movements(self):
        """Perform random mouse movements"""
        try:
            actions = ActionChains(self.driver)
            # _ means you dont care about the variable name you could do i too.
            # but remember for i in range method is always used to run a loop for a specific amount of times.
            # you cant do for i in range(array)
            for _ in range(random.randint(2, 4)):
                x_offset = random.randint(-200, 200)
                y_offset = random.randint(-200, 200)
                actions.move_by_offset(x_offset, y_offset)
                actions.perform()
                self._human_delay(0.2, 0.5)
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
    # BENTON COUNTY SCRAPER (WITH MANDATORY RANDOM BROWSING)
    # ============================================================================

    def scrape_benton_county(self, parcel_number: str):
        """
        Scrape Benton County - ALWAYS includes random browsing for anti-bot

        Args:
            parcel_number: The parcel number to search
        """
        print(f"\n{'='*80}")
        print(f"BENTON COUNTY - Scraping Parcel: {parcel_number}")
        print(f"{'='*80}\n")

        # MANDATORY: Always browse random sites for Benton County (ENHANCED)
        # print("⚠ BENTON COUNTY has VERY STRICT bot detection")
        # print("🤖 Deploying MAXIMUM anti-bot measures...\n")
        # print("📋 Phase 1: Building browsing history (this may take 1-2 minutes)...")
        # self.browse_random_sites(num_sites=random.randint(4, 6))  # More sites = better

        # Add longer delay before accessing target site
        print("\n📋 Phase 1: Transitioning to assessor website...")
        # print("   (Waiting 10-15 seconds to appear as normal user)...")
        # self._human_delay(10, 15)  # Critical delay

        try:
            print("Step 1: Navigating to Benton County Assessor...")
            self.driver.open("https://www.arcountydata.com/")
            self._human_delay(2, 4)
            self._random_scroll()

            print("Step 2: Selecting county dropdown...")
            wait = WebDriverWait(self.driver, self.timeout)

            try:
                self.driver.scroll_to('select[name="county"]')
                self._human_delay(2, 4)
            except Exception:
                print(
                    "  ⚠ County dropdown not found, skipping (not needed for direct navigation)"
                )

            # HUMAN VERIFICATION AUTO-CLICK
            print("\n" + "=" * 80)
            print("CHECKING FOR VERIFICATION CHECKBOX")
            print("=" * 80)

            # 2. Navigate with Reconnect (This is where the magic happens)
            url = "https://www.arcountydata.com/county.asp?county=Benton"
            print("Step 1: Navigating with uc_open_with_reconnect...")
            self.driver.open(url)
            # 3. Handle Potential Cloudflare Challenge
            print("Step 2: Checking for Cloudflare/Captchas...")
            if not self.driver.is_element_visible(".btn-success"):
                print("! Challenge detected. Attempting SB Bypass...")

                try:
                    self.driver.wait_for_element(
                        'input[type="checkbox"]', timeout=20)
                    print("✓ Checkbox is now visible. Triggering GUI bypass...")
                except:
                    print(
                        "! Checkbox didn't appear, but we might still be blocked. Trying GUI click anyway..."
                    )
                # Try specialized GUI click for Turnstile/Captcha
                self.driver.uc_gui_click_captcha()
                # self.driver.sleep(5)
                self._human_delay(5, 7)
            # self._human_delay(3, 5)

            print("=" * 80 + "\n")

            print("Step 3: Clicking Search Real Estate Property...")

            self.driver.scroll_to(".btn.btn-success.btn-lg.btn-block")
            self._human_delay(1, 3)

            self.driver.slow_click(".btn.btn-success.btn-lg.btn-block")
            self._human_delay(3, 5)

            print(f"Step 4: Entering parcel number: {parcel_number}")

            self.driver.scroll_to("#ParcelNumber")
            self.driver.slow_click("#ParcelNumber")

            self.driver.clear("#ParcelNumber")  # Clear it first
            for char in parcel_number:
                self.driver.press_keys("#ParcelNumber", char)
                # Real human random delay
                self.driver.sleep(random.uniform(0.1, 0.2))
            self._human_delay(2, 4)

            print("Step 4: Clicking Search...")
            # we dont need to do the following anymore we dont need to use our own methods like move human mouse etc
            # because selenium base is very efficient it by default waits for the item to appear and has methods like slow
            # click that take your cursor to the object and click it
            # form_search = wait.until(EC.element_to_be_clickable((By.NAME, "search")))
            # self._human_mouse_move(form_search)
            # form_search.click()
            self.driver.slow_click('input[name="search"]')
            self._human_delay(6, 8)

            print("Step 5: Clicking parcel link...")
            # This replaces the table wait, the link find, the scroll, and the mouse move.
            # Combined CSS: "table.table-striped-yellow" -> "tr td:first-child a"
            self.driver.slow_click(
                "table.table-striped-yellow tr td:first-child a")
            self._human_delay(4, 5)

            sourceUrl = self.driver.get_current_url()

            print("Step 6: Scraping all tabs...")
            try:
                data = self._scrape_benton_tabs(parcel_number)
            except Exception as e:
                print(f"✗ Error scraping tabs: {str(e)}")
                return {"error": str(e)}

            print(f"\n{'='*80}")
            print("✓ BENTON COUNTY - Complete!")
            print(f"{'='*80}\n")

            return data, sourceUrl

        except Exception as e:
            print(f"✗ Error: {str(e)}")
            return {"error": str(e)}

    def _scrape_benton_tabs(self, parcel_number: str) -> Dict[str, Any]:
        """Scrape all tabs from Benton County detail page"""
        data = {"county": "Benton", "parcel_number": parcel_number, "tabs": {}}

        self._human_delay(2, 3)

        tab_hrefs = [
            ("#Basic", "Basic"),
            ("#Land", "Land"),
            ("#Sales", "Sales"),
            ("#Valuation", "Valuation"),
            ("#Improvements", "Improvements"),
            ("#ParcelBoundary", "ParcelBoundary"),
        ]

        for href, tab_name in tab_hrefs:
            try:
                print(f"  → Tab: {tab_name}")

                # Click the tab header
                self.driver.scroll_to(f'a[href="{href}"]')
                self._human_delay(0.3, 0.7)
                print('before slow click')
                self.driver.slow_click(f'a[href="{href}"]')
                print('after slow click')
                self._human_delay(2, 4)

                # Scrape only the content that belongs to this tab
                self._scrape_benton_tab_content(tab_name, href)
                # data["tabs"][tab_name] = tab_data

            except Exception as e:
                # data["tabs"][tab_name] = {"error": str(e)}
                return {"error": str(e)}

        return self.data

    def _scrape_benton_tab_content(self, tab_name: str, href: str) -> Dict[str, Any]:
        """
        Extract content from the current tab.

        NOTE: The previous version grabbed ALL tables on the page on every
        iteration, which meant each tab in the final JSON contained the
        tables from every other tab as well. Here we scope the search to
        just the active tab's content container.
        """
        # content = {"tab_name": tab_name, "tables": []}

        try:
            # Each tab link points to a content container via its href:
            # e.g. href "#Basic" -> div with id="Basic". We use that
            # container as the root and only scrape tables inside it.

            # The good thing we did here was that we made the tab names and their id's static in the scrape benton tabs method
            # now we can for each id i.e href we can just find that container by their id i.e href and then just grab the table
            tab_container = self.driver.find_element(href)
            table = tab_container.query_selector("table")

            if tab_name == "Basic":
                self._extract_basicInfo(table)

            if tab_name == "Land":
                self._extract_land(table)

            if tab_name == "Sales":
                self._extract_sales(table)

            if tab_name == "Valuation":
                self._extract_valuation(table)

            if tab_name == "Improvements":
                self._extract_improvements(table)
            # if table_data:
            #     content["tables"].append(table_data)
        except Exception as e:
            print(f"XXXXXX error here:{str(e)}")

    def _extract_basicInfo(self, table):

        basicInfo = BasicInfoDTO()

        rows = table.query_selector_all("tr")

        for i, row in enumerate(rows):

            cells = row.query_selector_all("td")

            # label is header i.e Parcel Number:
            label = cells[0].text.strip().lower()
            value = cells[1].text.strip()

            if "parcel number" in label:
                basicInfo.parcel_number = value
            elif "county name" in label:
                basicInfo.county_name = value
            elif "property address" in label:
                basicInfo.property_address = value
            elif "collector's mailing address" in label:
                basicInfo.collecter_mailing_address = value
            elif "mailing address" in label:
                basicInfo.mailing_address = value
            elif "total acres" in label:
                basicInfo.total_acres = value
            elif "timber acres" in label:
                basicInfo.timber_acres = value
            elif "sec-twp-rng" in label:
                basicInfo.sec_twp_rng = value
            elif "lot/block" in label:
                basicInfo.lot_block = value
            elif "subdivision" in label:
                basicInfo.subdivision = value
            elif "legal description" in label:
                basicInfo.legal_description = value
            elif "school district" in label:
                basicInfo.school_district = value
            elif "homestead parcel" in label:
                basicInfo.homestead_parcel = value
            elif "tax status" in label:
                basicInfo.tax_status = value
            elif "over 65" in label:
                basicInfo.over_65 = value
            else:
                basicInfo.extra_fields[label] = value

            self.data.basic_info = basicInfo

    def _extract_land(self, table):

        land_divisions = []

        if not table:
            return

        rows = table.query_selector_all("tr")

        headers = []
        for row in rows:
            ths = row.query_selector_all("th")
            if ths:
                headers = [th.text.strip().lower() for th in ths]
                continue

            value_cells = row.query_selector_all("td")
            if not value_cells:
                continue

            division = LandDivisionsDTO()

            for i, value_cell in enumerate(value_cells):

                value = value_cell.text.strip()
                header = headers[i]

                if "land type" in header:
                    division.land_type = value
                elif "quantity" in header:
                    division.quantity = value
                elif "front width" in header:
                    division.front_width = value
                elif "rear width" in header:
                    division.rear_width = value
                elif "depth 1" in header:
                    division.depth_1 = value
                elif "depth 2" in header:
                    division.depth_2 = value
                elif "quarter" in header:
                    division.quarter = value
                else:
                    division.extra_fields[header] = value

            land_divisions.append(division)

        self.data.land_divisions = land_divisions

    def _extract_sales(self, table):

        sales_history = []

        if not table:
            return

        rows = table.query_selector_all("tr")

        headers = []
        for row in rows:
            ths = row.query_selector_all("th")
            if ths:
                # Header row mixes th and td elements, so grab all cells
                all_cells = row.query_selector_all("th, td")
                headers = [cell.text.strip().lower() for cell in all_cells]
                continue

            values = row.query_selector_all("td")
            if not values:
                continue

            sale = SalesHistoryDTO()

            for i, value_cell in enumerate(values):

                value = value_cell.text.strip()
                header = headers[i]

                if "filed" in header:
                    sale.filed = value
                elif "sold" in header:
                    sale.sold = value
                elif "price" in header:
                    sale.price = value
                elif "grantor" in header:
                    sale.grantor = value
                elif "grantee" in header:
                    sale.grantee = value
                elif "book" in header:
                    sale.book = value
                elif "page" in header:
                    sale.page = value
                elif "deed type" in header:
                    sale.deed_type = value
                else:
                    sale.extra_fields[header] = value

            sales_history.append(sale)

        self.data.sales_history = sales_history

    def _extract_valuation(self, table):

        valuation = ValuationInformationDTO()

        if not table:
            return

        rows = table.query_selector_all("tr")

        for row in rows:
            ths = row.query_selector_all("th")
            if ths:
                continue

            tds = row.query_selector_all("td")
            if not tds:
                continue

            label = tds[0].text.strip().lower()
            appraised = tds[1].text.strip() if len(tds) > 1 else ""
            # Assessment Year row uses colspan="2" so only 2 tds exist
            assessed = tds[2].text.strip() if len(tds) > 2 else appraised

            if "land" in label:
                valuation.land_appraised = appraised
                valuation.land_assessed = assessed
            elif "improvements" in label:
                valuation.improvements_appraised = appraised
                valuation.improvements_assessed = assessed
            elif "total value" in label:
                valuation.total_value_appraised = appraised
                valuation.total_value_assessed = assessed
            elif "taxable value" in label:
                valuation.taxable_value_appraised = appraised
                valuation.taxable_value_assessed = assessed
            elif "millage" in label:
                valuation.millage_appraised = appraised
                valuation.millage_assessed = assessed
            elif "estimated taxes" in label:
                valuation.estimated_taxes_appraised = appraised
                valuation.estimated_taxes_assessed = assessed
            elif "assessment year" in label:
                valuation.assessment_year = appraised
            else:
                valuation.extra_fields[f"{label}_appraised"] = appraised
                valuation.extra_fields[f"{label}_assessed"] = assessed

        self.data.valuation_information = valuation

    def _extract_improvements(self, table):
        improvement = ResidentialImprovementDTO()

        if not table:
            return

        rows = table.query_selector_all(":scope > tbody > tr")

        for i, row in enumerate(rows):
            if i <= 1:
                continue

            tds = row.query_selector_all(":scope > td")
            if not tds:
                continue

            # Rows 2-3: dual-column (living area / basement)
            if i in (2, 3) and len(tds) >= 4:
                label1 = tds[0].text.strip().lower()
                value1 = tds[1].text.strip()
                label2 = tds[2].text.strip().lower()
                value2 = tds[3].text.strip()

                self._map_improvement_field(improvement, label1, value1)
                self._map_improvement_field(improvement, label2, value2)

            # Row 4: empty first cell, then basement finished w/o partitions
            elif i == 4 and len(tds) >= 3:
                label = tds[1].text.strip().lower() if len(tds) > 1 else ""
                value = tds[2].text.strip() if len(tds) > 2 else ""
                if label:
                    self._map_improvement_field(improvement, label, value)

            # Row 5: totals (living area total / basement total)
            elif i == 5 and len(tds) >= 4:
                label1 = tds[0].text.strip().lower()
                value1 = tds[1].text.strip()
                label2 = tds[2].text.strip().lower()
                value2 = tds[3].text.strip()
                self._map_improvement_field(improvement, label1, value1)
                self._map_improvement_field(improvement, label2, value2)

            # Floor Covering row — nested table inside td[1]
            elif len(tds) >= 2 and "floor covering" in tds[0].text.strip().lower():
                nested_table = tds[1].query_selector("table")
                if nested_table:
                    nested_rows = nested_table.query_selector_all("tr")
                    for nrow in nested_rows:
                        ncells = nrow.query_selector_all("td")
                        if len(ncells) >= 3:
                            fc_label = ncells[0].text.strip().lower()
                            fc_value = (
                                f"{ncells[1].text.strip()} {ncells[2].text.strip()}"
                            )
                            if "carpet" in fc_label:
                                improvement.floor_covering_carpet = fc_value
                            elif "hardwood" in fc_label:
                                improvement.floor_covering_hardwood_sheath = fc_value
                            elif "ceramic" in fc_label:
                                improvement.floor_covering_ceramic = fc_value

            # Additive Items row — nested table inside td (skip header row)
            elif len(tds) >= 2 and "additive items" in tds[0].text.strip().lower():
                nested_table = tds[1].query_selector("table")
                if nested_table:
                    nested_rows = nested_table.query_selector_all("tr")
                    for ni, nrow in enumerate(nested_rows):
                        if ni == 0:
                            continue
                        ncells = nrow.query_selector_all("td")
                        if len(ncells) >= 4:
                            item = AdditiveItemsDTO(
                                additive_item=ncells[0].text.strip(),
                                quantity=ncells[1].text.strip(),
                                size=ncells[2].text.strip(),
                                description=ncells[3].text.strip(),
                            )
                            improvement.additive_items.append(item)

            # Outbuildings row — tds[0] has label + hidden modal with abbreviation legend,
            # tds[1] has the actual OBYI data table
            elif len(tds) >= 2 and "outbuilding" in tds[0].text.strip().lower():
                # Extract abbreviation legend from the modal table in tds[0]
                modal_table = tds[0].query_selector("table")
                if modal_table:
                    legend_rows = modal_table.query_selector_all("tbody tr")
                    for lrow in legend_rows:
                        lcells = lrow.query_selector_all("td")
                        if len(lcells) >= 2:
                            # PUSHING KEYS AND VALUES IN THE OBYI_ABBREVIATIONS DICTIONARY
                            improvement.obyi_abbreviations[lcells[0].text.strip()] = (
                                lcells[1].text.strip()
                            )

                # Extract actual OBYI data from tds[1] (skip header row)
                data_table = tds[1].query_selector("table")
                if data_table:
                    data_rows = data_table.query_selector_all("tr")
                    for ni, nrow in enumerate(data_rows):
                        if ni == 0:
                            continue
                        ncells = nrow.query_selector_all("td")
                        if len(ncells) >= 4:
                            ob = OutbuildingsAndYardImprovementsDTO(
                                obyi_item=ncells[0].text.strip(),
                                quantity=ncells[1].text.strip(),
                                size=ncells[2].text.strip(),
                                description=ncells[3].text.strip(),
                            )
                            improvement.outbuildings_and_yards_improvements.append(
                                ob)

            # Regular single key-value rows (Occupancy Type, Grade, etc.)
            elif len(tds) >= 2:
                label = tds[0].text.strip().lower()
                value = tds[1].text.strip()
                self._map_improvement_field(improvement, label, value)

        self.data.residential_improvements = improvement

    def _map_improvement_field(
        self, imp: ResidentialImprovementDTO, label: str, value: str
    ):
        if "living area 1st" in label:
            imp.living_area_1st_floor = value
        elif "living area 2nd" in label:
            imp.living_area_2nd_floor = value
        elif "living area total" in label:
            imp.living_area_total_square_feet = value
        elif "basement unfinished" in label:
            imp.basement_unfinished = value
        elif "basement finished w/o" in label or "basement finished without" in label:
            imp.basement_finished_without_partitions = value
        elif "basement finished w/" in label or "basement finished with" in label:
            imp.basement_finished_with_partitions = value
        elif "basement total" in label:
            imp.basement_total_square_feet = value
        elif "occupancy type" in label:
            imp.occupancy_type = value
        elif "grade" in label:
            imp.grade = value
        elif "story height" in label:
            imp.story_height = value
        elif "year built" in label:
            imp.year_built = value
        elif "effective age" in label:
            imp.effective_age = value
        elif "construction type" in label:
            imp.construction_type = value
        elif "roof type" in label:
            imp.roof_type = value
        elif "heat" in label:
            imp.heat_ac = value
        elif "fireplace" in label:
            imp.fireplace = value
        elif "bathroom" in label:
            imp.bathrooms = value
        elif "foundation type" in label:
            imp.foundation_type = value
        elif "floor type" in label:
            imp.floor_type = value
        else:
            imp.extra_fields[label] = value

    def _extract_table(self, table, tab_name) -> Optional[Dict[str, Any]]:
        """Extract data from HTML table"""
        table_data = {"headers": [], "rows": []}

        try:
            # Problems in this tab no TH every row me 1 cell key and 1 cell value
            if tab_name == "Basic":
                rows = table.query_selector_all("tr")
                for row in rows:
                    cells = row.query_selector_all("td")
                    if cells:
                        key = cells[0].text.strip()
                        value = cells[1].text.strip()
                        table_data["headers"].append(key)
                        table_data["rows"].append(value)
            # Problems in this tab no TH every row has its own TH and a column has its own table.
            elif tab_name == "Improvements":
                rows = table.query_selector_all("tr")
                for i, row in enumerate(rows):
                    if i == 0:
                        # IT HAS THE TH WE DONT NEED
                        continue
                    elif i == 1:
                        # IT HAS MAP AND PROPERTY PICTURE WE DONT NEED
                        continue
                    elif i == 2:
                        cells = row.query_selector_all("td")
                        if cells:
                            # SINCE THIS ROW HAS SAME 1st key 2nd value 3rd key 4th value
                            key1 = cells[0].text.strip()
                            table_data["headers"].append(key1)
                            value1 = cells[1].text.strip()
                            table_data["rows"].append(value1)
                            key2 = cells[2].text.strip()
                            table_data["headers"].append(key2)
                            value2 = cells[3].text.strip()
                            table_data["rows"].append(value2)
                    elif i == 3:
                        cells = row.query_selector_all("td")
                        if cells:
                            # SINCE THIS ROW HAS SAME 1st key 2nd value 3rd key 4th value
                            key1 = cells[0].text.strip()
                            table_data["headers"].append(key1)
                            value1 = cells[1].text.strip()
                            table_data["rows"].append(value1)
                            key2 = cells[2].text.strip()
                            table_data["headers"].append(key2)
                            value2 = cells[3].text.strip()
                            table_data["rows"].append(value2)
                    elif i == 4:
                        cells = row.query_selector_all("td")
                        if cells:
                            # SINCE THIS ROW HAS 1st CELL EMPTY, 2nd cell key, 3rd cell value
                            key = cells[1].text.strip()
                            table_data["headers"].append(key)
                            value = cells[2].text.strip()
                            table_data["rows"].append(value)
                    elif i == 5:
                        cells = row.query_selector_all("td")
                        if cells:
                            # SINCE THIS ROW HAS SAME 1st key 2nd value 3rd key 4th value
                            key1 = cells[0].text.strip()
                            table_data["headers"].append(key1)
                            value1 = cells[1].text.strip()
                            table_data["rows"].append(value1)
                            key2 = cells[2].text.strip()
                            table_data["headers"].append(key2)
                            value2 = cells[3].text.strip()
                            table_data["rows"].append(value2)
                    elif i == 18:
                        continue
                        # print(f"{i}")
                        # cells = row.query_selector_all("td")
                        # if cells:
                        #     # SINCE THIS ROW HAS SAME 1st key 2nd value is another table
                        #     key = cells[0].text.strip()
                        #     table_data["headers"].append(key)
                        #     tableNested = cells[1].query_selector("table")
                        #     nestedrows = tableNested.query_selector_all("tr")
                        #     for nestedrow in nestedrows:
                        #         cellsInTheNestedTable = nestedrow.query_selector_all(
                        #             "td"
                        #         )
                        #         if cellsInTheNestedTable:
                        #             # SINCE THIS ROW HAS 1st key 2nd value 3rd value
                        #             key1 = cellsInTheNestedTable[0].text.strip()
                        #             table_data["headers"].append(key1)
                        #             value1 = cellsInTheNestedTable[1].text.strip()
                        #             table_data["rows"].append(value1)
                        #             value2 = cellsInTheNestedTable[2].text.strip()
                        #             table_data["rows"].append(value2)
                    elif i == 19:
                        continue
                        # print(f"{i}")
                        # cells = row.query_selector_all("td")
                        # if cells:
                        #     # SINCE THIS ROW HAS SAME 1st key 2nd value is another table
                        #     key = cells[0].text.strip()
                        #     table_data["headers"].append(key)
                        #     tableNested = cells[1].query_selector("table")
                        #     if tableNested:
                        #         subrows = tableNested.query_selector_all("tr")
                        #         cellsOfFirstRowTd = subrows[0].query_selector_all("td")
                        #         # automatically saare cells pe chalega headers wali row ke 3rd cells i set kardenge i=2
                        #         for k, cell in enumerate(cellsOfFirstRowTd):
                        #             headerTd = cell.text.strip()
                        #             if headerTd:
                        #                 table_data["headers"].append(headerTd)
                        #                 # yehi i==0 logic yehi rahegi throughout
                        #                 for i, subrow in enumerate(subrows):
                        #                     if i == 0:
                        #                         continue

                        #                     nestedcells = subrow.query_selector_all(
                        #                         "td"
                        #                     )
                        #                     if nestedcells:
                        #                         nestedcell = nestedcells[k].text.strip()
                        #                         table_data["rows"].append(nestedcell)

                    elif i == 20:
                        continue

                    else:
                        # REST OF THE ROWS JUST HAVE A KEY AND A VALUE
                        cells = row.query_selector_all("td")
                        if cells:
                            key = cells[0].text.strip()
                            value = cells[1].text.strip()
                            table_data["headers"].append(key)
                            table_data["rows"].append(value)

            # Problems in this tab TH row me 2 TH and 4 TD
            elif tab_name == "Sales":
                rows = table.query_selector_all("tr")
                cellsOfFirstRowTh = rows[0].query_selector_all("th")
                # automatically pehly first th cell pe chalega phir 2nd th cell
                for k, cell in enumerate(cellsOfFirstRowTh):
                    headerTh = cell.text.strip()
                    if headerTh:
                        table_data["headers"].append(headerTh)
                        # yehi i==0 logic yehi rahegi throughout
                        for i, row in enumerate(rows):
                            if i == 0:
                                continue

                            cells = row.query_selector_all("td")
                            if cells:
                                cell = cells[k].text.strip()
                                table_data["rows"].append(cell)

                cellsOfFirstRowTd = rows[0].query_selector_all("td")
                # automatically saare cells pe chalega headers wali row ke 3rd cells i set kardenge i=2
                for k, cell in enumerate(cellsOfFirstRowTd, start=2):
                    headerTd = cell.text.strip()
                    if headerTd:
                        table_data["headers"].append(headerTd)
                        # yehi i==0 logic yehi rahegi throughout
                        for i, row in enumerate(rows):
                            if i == 0:
                                continue

                            cells = row.query_selector_all("td")
                            if cells:
                                cell = cells[k].text.strip()
                                table_data["rows"].append(cell)

            else:
                rows = table.query_selector_all("tr")
                for row in rows:
                    headers = row.query_selector_all("th")
                    if headers:
                        header_texts = [
                            h.text.strip() for h in headers if h.text.strip()
                        ]
                        if header_texts:
                            for text in header_texts:
                                table_data["headers"].append(text)

                    cells = row.query_selector_all("td")
                    if cells:
                        cell_texts = [c.text.strip()
                                      for c in cells if c.text.strip()]
                        if cell_texts:
                            for cell in cell_texts:
                                table_data["rows"].append(cell)
        except Exception as e:
            print(f"error while extracting from table {str(e)}")

        return table_data if (table_data["headers"] or table_data["rows"]) else None


def main():
    """Main execution"""
    scraper = BentonScraperStealth(headless=False, timeout=30)

    try:
        scraper.initialize()

        # Example parcels
        washington_parcel = "12345-67890"
        benton_parcel = "98765-43210"

        print("\n" + "=" * 80)
        print("COUNTY ASSESSOR SCRAPER - STEALTH MODE")
        print("=" * 80)

        # Benton County (automatic random browsing)
        benton_data = scraper.scrape_benton_county(benton_parcel)

        results = {"benton_county": benton_data}

        # Save results
        output_file = "/home/claude/assessor_data_stealth.json"
        with open(output_file, "w") as f:
            json.dump(results, f, indent=2)

        print(f"\n✓ Results saved to: {output_file}")

    except Exception as e:
        print(f"\n✗ FATAL ERROR: {str(e)}")
        import traceback

        traceback.print_exc()
    finally:
        scraper.close()


if __name__ == "__main__":
    main()
