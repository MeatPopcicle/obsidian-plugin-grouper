import { App, PluginSettingTab, Setting, setIcon } from "obsidian";
import PluginGrouperPlugin from "./main";

export class PluginGrouperSettingTab extends PluginSettingTab {
  plugin: PluginGrouperPlugin;
  private expandedPlugins: Set<string> = new Set();

  constructor(app: App, plugin: PluginGrouperPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("plugin-grouper-settings");

    containerEl.createEl("h2", { text: "My Plugins" });

    this.renderPluginSelector(containerEl);
    this.renderGroupedPlugins(containerEl);
  }

  private renderPluginSelector(containerEl: HTMLElement): void {
    const availablePlugins = this.getAvailablePlugins();

    new Setting(containerEl)
      .setName("Add plugin to group")
      .setDesc("Select a plugin to add to your grouped plugins")
      .addDropdown((dropdown) => {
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

  private getAvailablePlugins(): Map<string, string> {
    const plugins = new Map<string, string>();
    const manifests = this.app.plugins.manifests;
    const enabledPlugins = this.app.plugins.plugins;
    const groupedSet = new Set(this.plugin.settings.groupedPlugins);

    for (const id of Object.keys(manifests)) {
      // Skip this plugin and already grouped plugins
      if (id === this.plugin.manifest.id || groupedSet.has(id)) {
        continue;
      }
      // Only show enabled plugins
      if (enabledPlugins[id]) {
        plugins.set(id, manifests[id].name);
      }
    }

    return new Map([...plugins.entries()].sort((a, b) => a[1].localeCompare(b[1])));
  }

  private renderGroupedPlugins(containerEl: HTMLElement): void {
    const groupedPlugins = this.plugin.settings.groupedPlugins;

    if (groupedPlugins.length === 0) {
      containerEl.createEl("p", {
        text: "No plugins grouped yet. Select a plugin from the dropdown above.",
        cls: "plugin-grouper-empty",
      });
      return;
    }

    containerEl.createEl("h3", { text: "Grouped Plugins" });

    for (const pluginId of groupedPlugins) {
      this.renderPluginSection(containerEl, pluginId);
    }
  }

  private renderPluginSection(containerEl: HTMLElement, pluginId: string): void {
    const manifest = this.app.plugins.manifests[pluginId];
    const pluginInstance = this.app.plugins.plugins[pluginId];

    if (!manifest) {
      // Plugin was uninstalled
      this.renderMissingPlugin(containerEl, pluginId);
      return;
    }

    const section = containerEl.createDiv({ cls: "plugin-grouper-section" });
    const header = section.createDiv({ cls: "plugin-grouper-header" });

    // Expand/collapse icon
    const expandIcon = header.createSpan({ cls: "plugin-grouper-expand-icon" });
    const isExpanded = this.expandedPlugins.has(pluginId);
    setIcon(expandIcon, isExpanded ? "chevron-down" : "chevron-right");

    // Plugin name
    header.createSpan({ text: manifest.name, cls: "plugin-grouper-name" });

    // Remove button
    const removeBtn = header.createSpan({ cls: "plugin-grouper-remove" });
    setIcon(removeBtn, "x");
    removeBtn.setAttribute("aria-label", "Remove from group");
    removeBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      this.plugin.settings.groupedPlugins = this.plugin.settings.groupedPlugins.filter(
        (id) => id !== pluginId
      );
      await this.plugin.saveSettings();
      this.display();
    });

    // Toggle expand on header click
    header.addEventListener("click", () => {
      if (this.expandedPlugins.has(pluginId)) {
        this.expandedPlugins.delete(pluginId);
      } else {
        this.expandedPlugins.add(pluginId);
      }
      this.display();
    });

    // Settings content (if expanded)
    if (isExpanded) {
      const content = section.createDiv({ cls: "plugin-grouper-content" });
      this.renderPluginSettings(content, pluginId, pluginInstance);
    }
  }

  private renderMissingPlugin(containerEl: HTMLElement, pluginId: string): void {
    const section = containerEl.createDiv({ cls: "plugin-grouper-section plugin-grouper-missing" });
    const header = section.createDiv({ cls: "plugin-grouper-header" });

    header.createSpan({ text: `${pluginId} (not installed)`, cls: "plugin-grouper-name" });

    const removeBtn = header.createSpan({ cls: "plugin-grouper-remove" });
    setIcon(removeBtn, "x");
    removeBtn.addEventListener("click", async () => {
      this.plugin.settings.groupedPlugins = this.plugin.settings.groupedPlugins.filter(
        (id) => id !== pluginId
      );
      await this.plugin.saveSettings();
      this.display();
    });
  }

  private findPluginSettingTab(pluginId: string): PluginSettingTab | null {
    // Access Obsidian's internal setting tabs registry
    const setting = this.app.setting as unknown as {
      pluginTabs: PluginSettingTab[];
    };

    if (!setting.pluginTabs) {
      return null;
    }

    // Find the setting tab for this plugin
    for (const tab of setting.pluginTabs) {
      if (tab.plugin?.manifest?.id === pluginId) {
        return tab;
      }
    }

    return null;
  }

  private renderPluginSettings(
    containerEl: HTMLElement,
    pluginId: string,
    pluginInstance: unknown
  ): void {
    if (!pluginInstance) {
      containerEl.createEl("p", {
        text: "Plugin is not enabled.",
        cls: "plugin-grouper-notice",
      });
      return;
    }

    const settingTab = this.findPluginSettingTab(pluginId);

    if (!settingTab) {
      containerEl.createEl("p", {
        text: "This plugin has no settings.",
        cls: "plugin-grouper-notice",
      });
      return;
    }

    try {
      // Create a container for the embedded settings
      const settingsContainer = containerEl.createDiv({ cls: "plugin-grouper-embedded" });

      // Override the containerEl temporarily to render into our container
      const originalContainerEl = settingTab.containerEl;
      settingTab.containerEl = settingsContainer;

      // Call the plugin's display method
      settingTab.display();

      // Restore original container
      settingTab.containerEl = originalContainerEl;
    } catch (error) {
      containerEl.createEl("p", {
        text: "Failed to load settings. You can access them in the main settings panel.",
        cls: "plugin-grouper-error",
      });

      // Add a link to open the plugin's settings
      const link = containerEl.createEl("a", {
        text: "Open in Settings",
        cls: "plugin-grouper-link",
      });
      link.addEventListener("click", (e) => {
        e.preventDefault();
        // Navigate to the plugin's settings tab
        const setting = this.app.setting;
        setting.open();
        setting.openTabById(pluginId);
      });
    }
  }
}
