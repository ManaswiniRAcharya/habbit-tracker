GrowthPulse 2027 — Personal Habit & Growth Tracker
====================================================

1. Install Python (if you do not have it)
   - Windows: Download Python 3 from https://www.python.org/downloads/ and check
     "Add Python to PATH" during installation.
   - macOS / Linux: Install Python 3 via your package manager or python.org.
   - No extra pip packages are needed (uses Python standard library only).

2. Get Your Two Free API Keys
   - NewsData.io API key: Sign up at https://newsdata.io/ and copy your free API key.
   - Gemini API key: Sign up at https://aistudio.google.com/ and create a free key.

3. Add Your Keys to config.json
   Open config.json in Notepad (or any text editor) and fill in:
   {
     "newsdata_api_key": "YOUR_NEWSDATA_KEY",
     "gemini_api_key": "YOUR_GEMINI_KEY",
     "gemini_model": "gemini-2.5-flash"
   }
   Note: server.py blocks config.json so your keys are never sent to the browser.

4. Start the App
   - Windows: Double-click start.bat
   - macOS / Linux: Run ./start.sh in Terminal
   - Browser opens at http://127.0.0.1:8000

5. Backups & Daily Reset
   - A new day starts at 3:00 AM local time.
   - Data is saved in your browser's localStorage.
   - Click Export Backup regularly (and on Sundays) to save a JSON copy.
