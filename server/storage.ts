import { type ProxyRequest, type InsertProxyRequest, type ProxySettings, type InsertProxySettings } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  createProxyRequest(request: InsertProxyRequest): Promise<ProxyRequest>;
  getProxySettings(): Promise<ProxySettings>;
  updateProxySettings(settings: InsertProxySettings): Promise<ProxySettings>;
}

export class MemStorage implements IStorage {
  private proxyRequests: Map<string, ProxyRequest>;
  private proxySettings: ProxySettings;

  constructor() {
    this.proxyRequests = new Map();
    this.proxySettings = {
      id: randomUUID(),
      blockAds: true,
      javascriptEnabled: true,
      loadImages: true,
      proxyServer: "auto",
    };
  }

  async createProxyRequest(insertRequest: InsertProxyRequest): Promise<ProxyRequest> {
    const id = randomUUID();
    const request: ProxyRequest = { 
      ...insertRequest, 
      id,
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
}

export const storage = new MemStorage();
