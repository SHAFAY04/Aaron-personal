# Server Setup: Puppeteer Chrome Driver — Dependency Fix (Ubuntu)

This guide covers how to diagnose and fix missing shared library dependencies for the Puppeteer-managed Chrome binary on an Ubuntu server.

---

## Step 1 — Navigate to the Chrome Binary Directory

```bash
cd /home/ubuntu/project-dir/.cache/puppeteer/chrome/linux-146.0.7680.66/chrome-linux64
```

---

## Step 2 — Identify Missing Dependencies

Run the following command to list any shared libraries that Chrome requires but cannot find on the system:

```bash
ldd ./chrome | grep "not found"
```

**Example output:**

```
libatk-1.0.so.0 => not found
libatk-bridge-2.0.so.0 => not found
libcups.so.2 => not found
libxkbcommon.so.0 => not found
libatspi.so.0 => not found
libXcomposite.so.1 => not found
libXdamage.so.1 => not found
libXfixes.so.3 => not found
libXrandr.so.2 => not found
libgbm.so.1 => not found
libcairo.so.2 => not found
libpango-1.0.so.0 => not found
libasound.so.2 => not found
```

> **Tip:** If you encounter different missing libraries, pass the output to an AI tool or refer to Ubuntu package docs to identify the correct package names for each `.so` file.

---

## Step 3 — Install Missing Packages

Update the package list and install all required dependencies:

```bash
sudo apt update
sudo apt install -y libatk1.0-0 libatk-bridge2.0-0 libcups2 libxkbcommon0 libatspi2.0-0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libcairo2 libpango-1.0-0 libasound2 libnss3 libnspr4 libglib2.0-0 libgtk-3-0 fonts-liberation xdg-utils wget curl unzip
```

---

## Step 4 — Restart the Server (if needed)

After installation, a server restart may be required for the changes to take effect:

```bash
sudo reboot
```
