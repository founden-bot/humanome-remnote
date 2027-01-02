# 3D Anatomy for RemNote

Find the structures in your notes on a body you can turn. Click a line about the shoulder, then switch between the scapula and humerus to see how they fit together. Pick a muscle to check its origin, insertion, action and nerve.

## Install

Install **3D Anatomy** by Humanome directly from the [RemNote Plugin Marketplace](https://remnote.com/plugins/humanome-anatomy):

1. Open **Plugins** in RemNote (or visit `https://remnote.com/plugins/humanome-anatomy`).
2. Search for **3D Anatomy**, click **Install**, and click **Authorize plugin**.

## Study a note

1. On a computer, open the RemNote command menu and run **Open 3D Anatomy**.
2. Choose **Follow my notes**. Click a Rem to use its front and back and up to 40 direct children. Select a phrase to use only those words. Switch lines to change the view. Following pauses during flashcard practice.
3. Pick a name in the sidebar. Drag to turn the model and scroll to zoom. Some terms open a labeled drawing or a microscope slide instead.
4. Choose **Keep** to collect structures from several lines. **Clear kept** removes your collection. **Stop** clears it and stops following your notes.
5. With at least four structures you can name on the body, **Quiz me** opens a practice round on Humanome in your browser.

Try **Paste a list** for a longer outline, or **Try an example** without opening any notes. You can also use [the web version](https://humanome.co/remnote-3d-anatomy) with copied notes.

Matching uses a local dictionary. It recognizes English and Latin names, plus German, French, Spanish, Italian or Portuguese if chosen in the plugin settings. The viewer shows up to 80 matches. A full name such as “biceps brachii” works better than a short label. Check the matches before studying.

## Privacy and permissions

The plugin requests read access to the focused subtree. It never writes to your notes. Matching happens on your device. It keeps temporary selections in memory only. We recommend using study material without personal or patient information.

When you choose a study mode and have matches, the plugin loads the online viewer from humanome.co. The viewer receives public structure names and identifiers, the language, light or dark mode, the plugin source and version, and a temporary view number. The plugin does not send Humanome note text, note IDs, document titles or your RemNote identity. A larger view or quiz link contains identifiers or codes for the matched anatomy and the source of the visit. Anyone with the link can see which structures you studied.

Like other pages of Humanome, the online viewer receives normal web requests and counts usage such as opening the viewer and displaying a structure. An internet connection is required. [Humanome privacy policy](https://humanome.co/legal/privacy)

## Cost and support

The plugin and its viewer are free. The first five questions of each quiz on Humanome are free. Longer rounds require an optional Humanome Pro subscription. No Humanome account is needed to use the viewer or try a quiz.

This is an independent study aid by Humanome. For a missing term or an issue, [tell us what went wrong](https://github.com/founden-bot/humanome-remnote/issues) without including private notes.

## Building the plugin

With Node.js 22.12 or later, npm and zip installed, run `npm ci` and `npm run package`. This checks the types, runs the tests, validates the manifest and creates `PluginZip.zip` from the contents of `dist`.

The plugin code uses the [MIT license](LICENSE). The online 3D viewer, models, diagrams and slides remain separate from this repository.

## Spring 2027 Study Resources, Open Datasets & 3D Packs

- **Spring 2027 A&P, Nursing & Pre-Med Buyer Guide:** https://humanome.co/spring-2027-anatomy-guide
- **Open CC BY-SA 4.0 Anatomy CSV Dataset (171 muscles, 206 bones, 12 cranial nerves, 12 lab modules):** https://github.com/founden-bot/humanome-open-anatomy-study-packs-2027/releases/tag/v2027.11-spring-3d-anatomy-open-dataset
- **Humanome MCP Server for Claude, Cursor & Gemini CLI (`humanome-mcp@1.0.5`):** `npx -y humanome-mcp` | `https://humanome.co/mcp`
- **Spring 2027 Combined Exam Bundle ($14.99 on itch.io):** https://itch.io/s/255699/spring-2027-anatomy-nursing-exam-bundle-ap-teas-hesi
- **12-Model 3D Clinical Organs & Joints Pack ($29) & Complete 5-Pack 3D Bundle ($59, save $68):** https://humanome.co/anatomy-models/3d-pack | https://humanome.gumroad.com/l/complete-3d-anatomy-bundle | https://itch.io/s/255698/complete-3d-anatomy-creator-educator-bundle-5-packs
