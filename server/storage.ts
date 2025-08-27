import { type ProxyRequest, type InsertProxyRequest, type ProxySettings, type InsertProxySettings, type BrowserTab, type InsertBrowserTab } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  createProxyRequest(request: InsertProxyRequest): Promise<ProxyRequest>;
  getProxySettings(): Promise<ProxySettings>;
  updateProxySettings(settings: InsertProxySettings): Promise<ProxySettings>;
  getTabs(): Promise<BrowserTab[]>;
  createTab(tab: InsertBrowserTab): Promise<BrowserTab>;
  updateTab(id: string, tab: Partial<InsertBrowserTab>): Promise<BrowserTab>;
  deleteTab(id: string): Promise<void>;
  setActiveTab(id: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private proxyRequests: Map<string, ProxyRequest>;
  private proxySettings: ProxySettings;
  private browserTabs: Map<string, BrowserTab>;

  constructor() {
    this.proxyRequests = new Map();
    this.browserTabs = new Map();
    this.proxySettings = {
      id: randomUUID(),
      blockAds: true,
      javascriptEnabled: true,
      loadImages: true,
      proxyServer: "auto",
    };

    // Create default home tab
    const homeTab: BrowserTab = {
      id: randomUUID(),
      title: "New Tab",
      url: "",
      favicon: "",
      isActive: true,
      position: 0,
      content: null,
      timestamp: new Date(),
    };
    this.browserTabs.set(homeTab.id, homeTab);
  }

  async createProxyRequest(insertRequest: InsertProxyRequest): Promise<ProxyRequest> {
    const id = randomUUID();
    const request: ProxyRequest = { 
      ...insertRequest, 
      id,
      userAgent: insertRequest.userAgent || null,
      timestamp: new Date(),
    };
    this.proxyRequests.set(id, request);
    return request;
  }

  async getProxySettings(): Promise<ProxySettings> {
    return this.proxySettings;
  }

  async updateProxySettings(settings: InsertProxySettings): Promise<ProxySettings> {
    this.proxySettings = { ...this.proxySettings, ...settings };
    return this.proxySettings;
  }

  async getTabs(): Promise<BrowserTab[]> {
    return Array.from(this.browserTabs.values()).sort((a, b) => a.position - b.position);
  }

  async createTab(insertTab: InsertBrowserTab): Promise<BrowserTab> {
    const id = randomUUID();
    const tab: BrowserTab = {
      ...insertTab,
      id,
      favicon: insertTab.favicon || null,
      content: insertTab.content || null,
      isActive: insertTab.isActive || false,
      timestamp: new Date(),
    };
    this.browserTabs.set(id, tab);
    return tab;
  }

  async updateTab(id: string, updates: Partial<InsertBrowserTab>): Promise<BrowserTab> {
    const tab = this.browserTabs.get(id);
    if (!tab) throw new Error("Tab not found");
    
    const updatedTab: BrowserTab = { ...tab, ...updates };
    this.browserTabs.set(id, updatedTab);
    return updatedTab;
  }

  async deleteTab(id: string): Promise<void> {
    this.browserTabs.delete(id);
  }

  async setActiveTab(id: string): Promise<void> {
    // Set all tabs to inactive
    Array.from(this.browserTabs.values()).forEach(tab => {
      tab.isActive = false;
    });
    // Set the specified tab to active
    const targetTab = this.browserTabs.get(id);
    if (targetTab) {
      targetTab.isActive = true;
    }
  }
}

export const storage = new MemStorage();
