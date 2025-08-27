# Node.js HTTP Proxy Server

## Project Overview
A web-based HTTP proxy server built with Node.js that allows users to browse any website through the proxy. Features a simple web interface where users can enter URLs and browse websites anonymously.

## Architecture
- **Backend**: Express.js server with HTTP proxy functionality
- **Frontend**: React with Vite for the web interface
- **Proxy Engine**: Custom HTTP proxy implementation that forwards requests and responses
- **CORS Handling**: Proper CORS configuration for cross-origin requests

## Key Features
- Web interface for entering target URLs
- HTTP/HTTPS proxy functionality
- Request/response forwarding
- Basic error handling
- Cross-origin request support

## Recent Changes
- Added tabs functionality with tab management UI (2025-08-27)
- Implemented PWA features: manifest, service worker, install prompts
- Created browser-style tabbed interface with tab bar
- Added PWA icons and meta tags for app-like experience
- Updated schema to support browser tab storage
- Enhanced storage system with tab CRUD operations

## User Preferences
- Prefers web browser functionality over dev tools
- Wants a proxy that can be used anywhere

## Technical Stack
- Node.js + Express.js
- React + TypeScript
- Vite for bundling
- HTTP proxy middleware