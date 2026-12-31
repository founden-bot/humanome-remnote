import { declareIndexPlugin, type ReactRNPlugin, WidgetLocation } from "@remnote/plugin-sdk";
import { LANGUAGES } from "../reader";

async function activate(plugin: ReactRNPlugin) {
  await plugin.app.registerWidget("anatomy", WidgetLocation.RightSidebar, {
    dimensions: { height: 680, width: "100%" },
    widgetTabTitle: "3D Anatomy",
    ...(plugin.rootURL ? { widgetTabIcon: `${plugin.rootURL}logo.svg` } : {}),
    dontOpenByDefaultInTabLocation: true,
  });
  await plugin.app.registerCommand({
    id: "open-anatomy", name: "Open 3D Anatomy",
    action: async () => { await plugin.window.openWidgetInRightSidebar("anatomy"); }
  });
  await plugin.settings.registerDropdownSetting({
    id:"language", title:"Language of anatomy terms", description:"English and Latin names are always recognized.",
    options: Object.entries(LANGUAGES).map(([key,label])=>({key,label,value:key})), defaultValue:"en"
  });
}
declareIndexPlugin(activate, async () => {});
