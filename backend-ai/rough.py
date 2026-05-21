import traceback
from seleniumbase import SB

sb_context = None
driver = None

try:
    print("Starting browser...")
    sb_context = SB(
        uc=True,
        headless2=False,
        xvfb=True,
        chromium_arg="--no-sandbox,--disable-dev-shm-usage,--disable-gpu",
        binary_location="../backend-core/.cache/puppeteer/chrome/linux-146.0.7680.66/chrome-linux64/chrome"
    )
    driver = sb_context.__enter__()
    print("Browser started.")

    driver.open("https://nowsecure.nl")
    driver.sleep(3)
    print("Page title:", driver.get_title())
    print("SUCCESS - xvfb is working")

except Exception as e:
    print(f"FAILED: {e}")
    traceback.print_exc()

finally:
    try:
        if sb_context:
            sb_context.__exit__(None, None, None)
            print("Browser closed.")
    except Exception as e:
        print(f"Error closing browser: {e}")
