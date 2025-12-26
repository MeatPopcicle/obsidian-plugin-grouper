var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => PluginGrouperPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian2 = require("obsidian");

// src/types.ts
var DEFAULT_SETTINGS = {
  groupedPlugins: []
};

// src/SettingsTab.ts
var import_obsidian = require("obsidian");
var PluginGrouperSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.expandedPlugins = /* @__PURE__ */ new Set();
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("plugin-grouper-settings");
    containerEl.createEl("h2", { text: "My Plugins" });
    this.renderPluginSelector(containerEl);
    this.renderGroupedPlugins(containerEl);
  }
  renderPluginSelector(containerEl) {
    const availablePlugins = this.getAvailablePlugins();
    new import_obsidian.Setting(containerEl).setName("Add plugin to group").setDesc("Select a plugin to add to your grouped plugins").addDropdown((dropdown) => {
      dropdown.addOption("", "-- Select a plugin --");
      for (const [id, name] of availablePlugins) {
        dropdown.addOption(id, name);
      }
      dropdown.onChange(async (value) => {
        if (value && !this.plugin.settings.groupedPlugins.includes(value)) {
          this.plugin.settings.groupedPlugins.push(value);
          await this.plugin.saveSettings();
          this.display();
        }
        dropdown.setValue("");
      });
    });
  }
  getAvailablePlugins() {
    const plugins = /* @__PURE__ */ new Map();
    const manifests = this.app.plugins.manifests;
    const enabledPlugins = this.app.plugins.plugins;
    const groupedSet = new Set(this.plugin.settings.groupedPlugins);
    for (const id of Object.keys(manifests)) {
      if (id === this.plugin.manifest.id || groupedSet.has(id)) {
        continue;
      }
      if (enabledPlugins[id]) {
        plugins.set(id, manifests[id].name);
      }
    }
    return new Map([...plugins.entries()].sort((a, b) => a[1].localeCompare(b[1])));
  }
  renderGroupedPlugins(containerEl) {
    const groupedPlugins = this.plugin.settings.groupedPlugins;
    if (groupedPlugins.length === 0) {
      containerEl.createEl("p", {
        text: "No plugins grouped yet. Select a plugin from the dropdown above.",
        cls: "plugin-grouper-empty"
      });
      return;
    }
    containerEl.createEl("h3", { text: "Grouped Plugins" });
    for (const pluginId of groupedPlugins) {
      this.renderPluginSection(containerEl, pluginId);
    }
  }
  renderPluginSection(containerEl, pluginId) {
    const manifest = this.app.plugins.manifests[pluginId];
    const pluginInstance = this.app.plugins.plugins[pluginId];
    if (!manifest) {
      this.renderMissingPlugin(containerEl, pluginId);
      return;
    }
    const section = containerEl.createDiv({ cls: "plugin-grouper-section" });
    const header = section.createDiv({ cls: "plugin-grouper-header" });
    const expandIcon = header.createSpan({ cls: "plugin-grouper-expand-icon" });
    const isExpanded = this.expandedPlugins.has(pluginId);
    (0, import_obsidian.setIcon)(expandIcon, isExpanded ? "chevron-down" : "chevron-right");
    header.createSpan({ text: manifest.name, cls: "plugin-grouper-name" });
    const removeBtn = header.createSpan({ cls: "plugin-grouper-remove" });
    (0, import_obsidian.setIcon)(removeBtn, "x");
    removeBtn.setAttribute("aria-label", "Remove from group");
    removeBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      this.plugin.settings.groupedPlugins = this.plugin.settings.groupedPlugins.filter(
        (id) => id !== pluginId
      );
      await this.plugin.saveSettings();
      this.display();
    });
    header.addEventListener("click", () => {
      if (this.expandedPlugins.has(pluginId)) {
        this.expandedPlugins.delete(pluginId);
      } else {
        this.expandedPlugins.add(pluginId);
      }
      this.display();
    });
    if (isExpanded) {
      const content = section.createDiv({ cls: "plugin-grouper-content" });
      this.renderPluginSettings(content, pluginId, pluginInstance);
    }
  }
  renderMissingPlugin(containerEl, pluginId) {
    const section = containerEl.createDiv({ cls: "plugin-grouper-section plugin-grouper-missing" });
    const header = section.createDiv({ cls: "plugin-grouper-header" });
    header.createSpan({ text: `${pluginId} (not installed)`, cls: "plugin-grouper-name" });
    const removeBtn = header.createSpan({ cls: "plugin-grouper-remove" });
    (0, import_obsidian.setIcon)(removeBtn, "x");
    removeBtn.addEventListener("click", async () => {
      this.plugin.settings.groupedPlugins = this.plugin.settings.groupedPlugins.filter(
        (id) => id !== pluginId
      );
      await this.plugin.saveSettings();
      this.display();
    });
  }
  findPluginSettingTab(pluginId) {
    var _a, _b;
    const setting = this.app.setting;
    if (!setting.pluginTabs) {
      return null;
    }
    for (const tab of setting.pluginTabs) {
      if (((_b = (_a = tab.plugin) == null ? void 0 : _a.manifest) == null ? void 0 : _b.id) === pluginId) {
        return tab;
      }
    }
    return null;
  }
  renderPluginSettings(containerEl, pluginId, pluginInstance) {
    if (!pluginInstance) {
      containerEl.createEl("p", {
        text: "Plugin is not enabled.",
        cls: "plugin-grouper-notice"
      });
      return;
    }
    const settingTab = this.findPluginSettingTab(pluginId);
    if (!settingTab) {
      containerEl.createEl("p", {
        text: "This plugin has no settings.",
        cls: "plugin-grouper-notice"
      });
      return;
    }
    try {
      const settingsContainer = containerEl.createDiv({ cls: "plugin-grouper-embedded" });
      const originalContainerEl = settingTab.containerEl;
      settingTab.containerEl = settingsContainer;
      settingTab.display();
      settingTab.containerEl = originalContainerEl;
    } catch (error) {
      containerEl.createEl("p", {
        text: "Failed to load settings. You can access them in the main settings panel.",
        cls: "plugin-grouper-error"
      });
      const link = containerEl.createEl("a", {
        text: "Open in Settings",
        cls: "plugin-grouper-link"
      });
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const setting = this.app.setting;
        setting.open();
        setting.openTabById(pluginId);
      });
    }
  }
};

// src/main.ts
var PluginGrouperPlugin = class extends import_obsidian2.Plugin {
  constructor() {
    super(...arguments);
    this.settings = DEFAULT_SETTINGS;
  }
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new PluginGrouperSettingTab(this.app, this));
  }
  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
};
