import { Plugin } from "obsidian";
import { PluginGrouperSettings, DEFAULT_SETTINGS } from "./types";
import { PluginGrouperSettingTab } from "./SettingsTab";

export default class PluginGrouperPlugin extends Plugin {
  settings: PluginGrouperSettings = DEFAULT_SETTINGS;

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
}
