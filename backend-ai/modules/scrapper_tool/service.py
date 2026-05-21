import json
import os
from dataclasses import asdict, is_dataclass
from core.config import settings


def _unwrap_scraper_result(result):
    """
    Scrapers may return (payload, source_url) or a legacy bare payload.
    Some Benton paths return {"error": "..."} instead of raising.
    """
    if isinstance(result, dict) and result.get("error"):
        raise RuntimeError(result["error"])
    if isinstance(result, tuple) and len(result) == 2:
        return result[0], result[1]
    return result, None


def _resolve_chrome_path() -> str | None:
    """Resolve CHROME_BINARY_PATH to an absolute path, or return None if unset."""
    raw = settings.CHROME_BINARY_PATH
    if not raw:
        return None
    resolved = os.path.abspath(raw)
    if not os.path.isfile(resolved):
        print(f"⚠ Chrome binary not found at: {resolved}")
        return None
    return resolved


def _payload_to_dict(payload):
    """Normalize scraper payloads to plain dicts for JSON serialization."""
    if isinstance(payload, dict):
        return dict(payload)
    if is_dataclass(payload):
        return asdict(payload)
    if hasattr(payload, "model_dump"):
        return payload.model_dump()
    if hasattr(payload, "dict"):
        return payload.dict()
    raise TypeError(f"Unsupported payload type: {type(payload).__name__}")


class ScrapperService:

    def scrape_benton(self, parcel_number: str, max_retries: int = 2):
        try:
            from modules.scrapper_tool.scripts.benton_scraper_stealth import (
                BentonScraperStealth,
            )

            ScraperClass = BentonScraperStealth
        except ImportError as e:
            print(f"❌ Import failed. Detailed error: {e}")
            return {"error": str(e)}

        
        scraper = ScraperClass(
            headless=False,
            timeout=45,
            chrome_binary_path=_resolve_chrome_path(),
        )

        try:
            scraper.initialize()
            print(f"\n{'='*80}")
            print(
                f"Scraping Benton County...")
            print(f"{'='*80}")

            try:
                benton_payload, source_url = _unwrap_scraper_result(
                    scraper.scrape_benton_county(parcel_number)
                )

                # Convert dataclass to dict for JSON serialization
                benton_dict = _payload_to_dict(benton_payload)
                if source_url:
                    benton_dict["sourceUrl"] = source_url

                # Saving the results into the json file
                output_file = f"benton_data_stealth.json"
                with open(output_file, "w") as f:
                    json.dump(benton_dict, f, indent=2)

                return benton_dict

            except Exception as e:
                last_error = str(e)
                print(f"✗ Error scraping Benton County: {last_error}")
                raise Exception(f"✗ Error scraping Benton County: {last_error}")
                
        except Exception as e:
            last_error = str(e)
            raise Exception(f"\nFatal error: {last_error}")

        finally:
            scraper.close()
            print("\nBrowser closed.")

        return {"error": {last_error}}

    def scrape_washington_stealth(self, parcel_number: str, max_retries: int = 2):

        try:
            from modules.scrapper_tool.scripts.county_assessor_scraper_stealth import (
                CountyAssessorScraperStealth,
            )

            ScraperClass = CountyAssessorScraperStealth
        except ImportError as e:
            print(f"❌ Import failed. Detailed error: {e}")
            return {"error": str(e)}

        last_error = None
        scraper = ScraperClass(
            headless=True,
            timeout=45,
            chrome_binary_path=_resolve_chrome_path(),
        )

        try:
            scraper.initialize()
            print(f"\n{'='*80}")
            print(
                f"Scraping Washington County...")
            print(f"{'='*80}")

            enable_wash_stealth = True

            try:
                wash_payload, source_url = _unwrap_scraper_result(
                    scraper.scrape_washington_county(
                        parcel_number,
                        enable_random_browsing=enable_wash_stealth,
                    )
                )
                washington_dict = _payload_to_dict(wash_payload)
                if source_url:
                    washington_dict["sourceUrl"] = source_url
                return washington_dict

            except Exception as e:
                last_error = str(e)
                print(f"✗ Error scraping Washington County: {last_error}")
                raise Exception(f"✗ Error scraping Washington County: {last_error}")

        except Exception as e:
            last_error = str(e)
            print(f"\nFatal error: {last_error}")
            raise Exception(f"\nFatal error: {last_error}")

        finally:
            scraper.close()
            print("\nBrowser closed.")

        return {"error": f"All {max_retries} attempts failed: {last_error}"}
