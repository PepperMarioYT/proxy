import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProxyRequestSchema, insertProxySettingsSchema, insertBrowserTabSchema } from "@shared/schema";
import axios from "axios";
import * as cheerio from "cheerio";
import { URL } from "url";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Get proxy settings
  app.get("/api/proxy/settings", async (req, res) => {
    try {
      const settings = await storage.getProxySettings();
      res.json(settings);
    } catch (error) {
      res.status(500).json({ message: "Failed to get proxy settings" });
    }
  });

  // Update proxy settings
  app.patch("/api/proxy/settings", async (req, res) => {
    try {
      const validatedSettings = insertProxySettingsSchema.parse(req.body);
      const settings = await storage.updateProxySettings(validatedSettings);
      res.json(settings);
    } catch (error) {
      res.status(400).json({ message: "Invalid settings data" });
    }
  });

  // Proxy request handler
  app.post("/api/proxy/fetch", async (req, res) => {
    try {
      const { url, userAgent } = insertProxyRequestSchema.parse(req.body);
      
      // Log the request
      await storage.createProxyRequest({ url, userAgent });

      // Validate URL
      let targetUrl: URL;
      try {
        targetUrl = new URL(url.startsWith('http') ? url : `https://${url}`);
      } catch {
        return res.status(400).json({ message: "Invalid URL format" });
      }

      // Fetch the content
      const response = await axios.get(targetUrl.toString(), {
        headers: {
          'User-Agent': userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate, br',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
        },
        timeout: 30000,
        maxRedirects: 5,
      });

      const contentType = response.headers['content-type'] || '';
      
      // Handle HTML content
      if (contentType.includes('text/html')) {
        const $ = cheerio.load(response.data);
        
        // Rewrite URLs to go through proxy
        const rewriteUrl = (originalUrl: string) => {
          if (!originalUrl) return originalUrl;
          
          try {
            let absoluteUrl: string;
            if (originalUrl.startsWith('http')) {
              absoluteUrl = originalUrl;
            } else if (originalUrl.startsWith('//')) {
              absoluteUrl = targetUrl.protocol + originalUrl;
            } else if (originalUrl.startsWith('/')) {
              absoluteUrl = `${targetUrl.protocol}//${targetUrl.host}${originalUrl}`;
            } else {
              absoluteUrl = new URL(originalUrl, targetUrl.toString()).toString();
            }
            
            return `/api/proxy/resource?url=${encodeURIComponent(absoluteUrl)}`;
          } catch {
            return originalUrl;
          }
        };

        // Rewrite various URL attributes
        $('a[href]').each((_, el) => {
          const href = $(el).attr('href');
          if (href && !href.startsWith('#') && !href.startsWith('mailto:') && !href.startsWith('tel:')) {
            $(el).attr('href', rewriteUrl(href));
          }
        });

        $('img[src]').each((_, el) => {
          const src = $(el).attr('src');
          $(el).attr('src', rewriteUrl(src!));
        });

        $('link[href]').each((_, el) => {
          const href = $(el).attr('href');
          $(el).attr('href', rewriteUrl(href!));
        });

        $('script[src]').each((_, el) => {
          const src = $(el).attr('src');
          $(el).attr('src', rewriteUrl(src!));
        });

        $('form[action]').each((_, el) => {
          const action = $(el).attr('action');
          $(el).attr('action', rewriteUrl(action!));
        });

        // Inject base tag to help with relative URLs
        $('head').prepend(`<base href="${targetUrl.origin}/">`);

        res.json({
          content: $.html(),
          contentType: 'text/html',
          title: $('title').text() || 'Untitled',
          url: targetUrl.toString(),
        });
      } else {
        // Handle other content types (CSS, JS, images, etc.)
        res.json({
          content: response.data,
          contentType,
          url: targetUrl.toString(),
        });
      }
    } catch (error: any) {
      console.error('Proxy fetch error:', error.message);
      if (error.code === 'ENOTFOUND') {
        res.status(404).json({ message: "Website not found or unreachable" });
      } else if (error.code === 'ECONNREFUSED') {
        res.status(503).json({ message: "Connection refused by target server" });
      } else if (error.code === 'ETIMEDOUT') {
        res.status(408).json({ message: "Request timeout" });
      } else {
        res.status(500).json({ message: "Failed to fetch content" });
      }
    }
  });

  // Resource proxy handler for images, CSS, JS, etc.
  app.get("/api/proxy/resource", async (req, res) => {
    try {
      const { url } = req.query;
      
      if (!url || typeof url !== 'string') {
        return res.status(400).json({ message: "URL parameter required" });
      }

      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        },
        timeout: 15000,
      });

      const contentType = response.headers['content-type'] || '';
      res.set('Content-Type', contentType);
      res.send(response.data);
    } catch (error) {
      res.status(404).send('Resource not found');
    }
  });

  // Tab management routes
  app.get("/api/tabs", async (req, res) => {
    try {
      const tabs = await storage.getTabs();
      res.json(tabs);
    } catch (error) {
      res.status(500).json({ message: "Failed to get tabs" });
    }
  });

  app.post("/api/tabs", async (req, res) => {
    try {
      const validatedTab = insertBrowserTabSchema.parse(req.body);
      const tab = await storage.createTab(validatedTab);
      res.json(tab);
    } catch (error) {
      res.status(400).json({ message: "Invalid tab data" });
    }
  });

  app.patch("/api/tabs/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const tab = await storage.updateTab(id, updates);
      res.json(tab);
    } catch (error) {
      res.status(400).json({ message: "Failed to update tab" });
    }
  });

  app.delete("/api/tabs/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteTab(id);
      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ message: "Failed to delete tab" });
    }
  });

  app.post("/api/tabs/:id/activate", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.setActiveTab(id);
      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ message: "Failed to activate tab" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
