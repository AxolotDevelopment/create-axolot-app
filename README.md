#  create-axolot-app

The official interactive project generator for **Axolot CMS**. Scaffold a new Astro project connected to your AI-native CMS in seconds.

[![NPM Version](https://img.shields.io/npm/v/create-axolot-app?color=E67E22&style=flat-square)](https://www.npmjs.com/package/create-axolot-app)
[![Astro Version](https://img.shields.io/badge/Astro-v5.0+-BC3FEE?style=flat-square)](https://astro.build)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](https://github.com/axolot-ai/sdk/blob/main/LICENSE)

---

## 🚀 Usage

Run the following command in your terminal to start the interactive generator:

```bash
npm create axolot-app@latest
# or
pnpm create axolot-app@latest
# or
yarn create axolot-app
```

The generator will prompt you for:
1.  **Project Directory Name**: Where you want to create your new site (e.g., `./my-axolot-site`).
2.  **Site ID (UUID)**: The unique identifier of your site from the Axolot Dashboard.
3.  **API Token (API Key)**: Your developer credentials to authorize the SDK and MCP connection.

---

## 📦 What's Included?

The CLI automatically scaffolds a complete Astro project with:
*   **Astro & Tailwind CSS**: Fully configured and ready to build.
*   **Axolot Astro SDK (`@axolot-ai/sdk`)**: Installed and registered in `astro.config.mjs`.
*   **Sync Bridge**: The `<AxolotBridge />` component placed in your main layout to sync pages and support visual click-editing.
*   **Interactive Slots**: Sample editable sections with the `<Slot />` component.
*   **Environment Configuration**: A pre-populated `.env` file containing your Site ID and API Token.

---

## 🔗 Resources

*   **Official Website**: [axolotcms.com](https://axolotcms.com)
*   **Documentation**: [axolotcms.com/docs](https://axolotcms.com/docs)
*   **Astro SDK**: [github.com/AxolotDevelopment/Axolot-SDK](https://github.com/AxolotDevelopment/Axolot-SDK)
