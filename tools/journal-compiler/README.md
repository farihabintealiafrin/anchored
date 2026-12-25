# Journal compiler

Gathers your old writing from Word, Google Docs, Google Keep, Penzu, Dabble Me and Thyself into one tidy, dated collection. It runs on your own computer and sends nothing anywhere.

You get three files:

- **journalArchive.json** to bring into Anchored
- **journalArchive.html**, a page you can open in any browser, even offline, to search and read everything
- **report.txt**, which lists what was read, what couldn't be, and which dates are guesses

## Step by step on Windows

### 1. Install Python (once)
1. Open **https://www.python.org/downloads/** and press the big download button. It gives you the Python install manager.
2. Open the downloaded file and press **Install**.
3. Press the **Windows key**, type `cmd` and press **Enter**. A black window opens.
4. Type `py` and press **Enter**. The first time, it downloads Python itself. If it asks you a question, type `y` and press Enter.
5. When you see `>>>`, Python is ready. Type `exit()` and press Enter.
6. Only if you have PDF files (Penzu exports are PDFs), type this and press Enter:

   ```
   py -m pip install pypdf
   ```

### 2. Get the folder ready (once)
1. Right-click the **journal-compiler** zip, choose **Extract All**, and pick a place that isn't shared or synced. A new folder such as `C:\Journal` is good. Desktop and Documents are often copied to OneDrive.
2. Open the extracted folder and double-click **Run journal compiler**. If Windows shows a blue "protected your PC" box, press **More info**, then **Run anyway**. It shows that box for small scripts it hasn't seen before.
3. It makes a folder called **input**, with one folder inside for each app.

### 3. Get your writing out of each app
Put each export in the folder with that app's name. Zips can stay zipped.

| App | How to export |
| --- | --- |
| **Word** | Copy your `.docx` files in. Open older `.doc` files in Word and save them as `.docx` first. |
| **Google Docs** | One document: **File → Download → Microsoft Word (.docx)**. All of them: **takeout.google.com** → Deselect all → tick **Drive** → export. |
| **Google Keep** | **takeout.google.com** → Deselect all → tick **Keep** → export. Put the zip in as it is. |
| **Penzu** | Penzu exports a **PDF**, and only on Penzu Pro. Without Pro, copy entries into a Word or text file with each date on its own line. |
| **Dabble Me** | Sign in on the website, open **dabble.me/entries/export** and download the zip or the Markdown file. |
| **Thyself** | Use whatever the app offers: PDF, text, CSV, JSON or Word. If it has no export, copy entries into a Word file with each date on its own line. |

Letters can go in **Letters**. Anything inside a folder called **Private** (for example `input\Word\Private`) is marked private, so Anchored puts it in your encrypted Private Journal.

### 4. Run it
Double-click **Run journal compiler** again. It asks what you call yourself in letters, so "Dear (your name)" is read as a letter to yourself. When it finishes, your three files are in the **output** folder.

You can run it as often as you like. It never changes your exports. It rewrites the three files in **output** each time.

### 5. Bring it into Anchored
1. Unlock your **Private Journal** first if some pieces are private.
2. Open **Heart → Bring in writing → Choose files** and pick **journalArchive.json**.
3. Look through the list, untick anything you don't want (shopping lists from Keep, perhaps), then press **Import**.

Bringing in the same file twice is fine for ordinary pieces: Anchored skips the ones it already has. Private pieces aren't checked that way, so bring those in once.

## Good to know
- **Keep the output private.** Both files hold your writing in plain, readable form with no password, private pieces included. Once you've imported, keep them somewhere safe or delete them.
- **Guessed dates.** When a piece has no clear date, the compiler makes a best guess and Anchored shows "date guessed" until you change it.
- **03/04/2023** is read as 3 April unless other dates in the same file show the month comes first. To switch, open the black window in this folder and run `py compile_journal.py --month-first`.
- **Copies.** The same piece saved in two apps is kept once.
- **Pictures** aren't brought in. They stay in your exports.
- **Bangla in PDFs** can come out scrambled, because of how PDFs store it. Word or text files are safer for Bangla.

## If something goes wrong
- **"Python isn't installed yet"**: do step 1 again, then restart the computer.
- **A file couldn't be read**: `report.txt` says which one and what to do.
- **Entries run together**: the dates in that file are written in a way the compiler doesn't know yet. Tell Claude what one date line looks like. There's no need to share the entry itself.
