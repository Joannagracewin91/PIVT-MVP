# PIVT Glass UI - Technical Specification

**Author:** Manus AI
**Date:** January 1, 2026
**Version:** 1.0

## 1. Introduction

This document provides a detailed technical specification for the PIVT Glass UI, a sophisticated and visually rich interface for the PIVT disbursement platform. The Glass UI offers multiple views for deal analysis, payment tracking, and compliance monitoring, all unified under a dark, translucent "glassmorphism" theme. This specification is intended to guide the redesign and future development of the Glass UI by providing a comprehensive overview of its current architecture, components, and functionality.

## 2. Architecture Overview

The PIVT Glass UI is a single-page application (SPA) built with **React** and **TypeScript**. It leverages a modern frontend stack to deliver a highly interactive and responsive user experience. The architecture is designed to be modular and scalable, with a clear separation of concerns between state management, UI components, and business logic.

### 2.1. Technology Stack

| Layer | Technology | Description |
|---|---|---|
| **UI Framework** | React 18 | Core library for building the user interface |
| **Language** | TypeScript | Provides static typing for improved code quality and maintainability |
| **Styling** | Tailwind CSS | A utility-first CSS framework for rapid UI development |
| **Animation** | Framer Motion | A production-ready motion library for React |
| **State Management** | Custom `useState` and `useMemo` hooks | Local component state and memoized calculations for performance |

### 2.2. File Structure

The main component for the Glass UI is located at `src/pages/PIVTGlass.tsx`. This file contains the core logic for the page, including state management, view rendering, and data definitions. The component is structured as a single, large functional component that encapsulates all the functionality of the Glass UI.

## 3. Component Structure

The Glass UI is composed of several key components, each responsible for a specific part of the user interface. These components are defined within the `PIVTGlass.tsx` file and are not currently separated into individual files.

### 3.1. Main Component: `PIVTGlass`

This is the root component for the Glass UI. It manages the active view, navigation state, and user interactions. It also contains the layout structure, including the sidebar, header, main content area, and footer.

### 3.2. View Components

The Glass UI features four distinct views, each rendered conditionally based on the `activeView` state:

| View | Description |
|---|---|
| **Ontology View** | The default view, displaying a graph of deal entities and their connections. |
| **Waterfall View** | A detailed breakdown of the payment waterfall with tiers and progress bars. |
| **Stakeholders View** | A KYC and compliance-focused view showing stakeholder verification status. |
| **Universe View** | A hierarchical view of the entire deal universe, from funds to individual documents. |

### 3.3. Shared Components

Several smaller, reusable components are used across the different views:

| Component | Description |
|---|---|
| `OntologyNode` | Renders a single node in the ontology graph with status-based coloring and icons. |
| `WaterfallTierRow` | Displays a single tier in the waterfall view with an animated progress bar. |
| `KYCStatCard` | A card component for displaying key KYC statistics. |

## 4. State Management

The Glass UI relies on local component state managed by React's `useState` and `useMemo` hooks. There is no centralized state management library like Redux or Zustand in use for this specific page. All data is hardcoded within the `PIVTGlass.tsx` file.

### 4.1. State Variables

| State Variable | Type | Description |
|---|---|---|
| `activeNav` | `string` | The ID of the currently active navigation item. |
| `activeView` | `'ontology' | 'waterfall' | 'stakeholders' | 'universe'` | The currently displayed view. |
| `selectedEntity` | `Entity | null` | The currently selected entity in the ontology view. |
| `zoom` | `number` | The zoom level of the ontology graph. |
| `searchQuery` | `string` | The current search query. |
| `entityFilters` | `string[]` | An array of entity types to display in the ontology view. |
| `fullOntology` | `boolean` | A toggle for showing the full ontology graph. |
| `viewMode` | `'glass' | 'universe'` | The current view mode (Navigation or Entities). |

### 4.2. Data Flow

All data for the Glass UI is hardcoded as constants within the `PIVTGlass.tsx` file. This includes:

- `glassNavItems` and `universeNavItems`: Navigation items for the sidebar.
- `demoEntities`: An array of entities for the ontology and universe views.
- `waterfallTiers`: An array of tiers for the waterfall view.
- `kycStats`: An object with KYC statistics.

This data is passed down to the various components as props. There is no data fetching from an API or external source.

## 5. Views and Interactions

The Glass UI is highly interactive, with numerous features designed to provide a rich user experience.

### 5.1. Ontology View

- **Interactive Graph**: Users can click on nodes to select them and view details.
- **Zoom and Pan**: The graph can be zoomed in and out, and panned to explore different areas.
- **Filtering**: Users can filter the displayed entities by type.
- **Legend and Stats**: A legend explains the color-coding of the nodes, and a stats panel shows the number of nodes and connections.

### 5.2. Waterfall View

- **Animated Progress Bars**: The waterfall tiers feature animated progress bars that fill on load.
- **Quick Actions**: Buttons for viewing the full ontology, exporting a report, and running a compliance check.

### 5.3. Stakeholders View

- **KYC Stats**: A grid of cards displays key KYC statistics.
- **Visual KYC Status**: Stakeholder nodes are color-coded to indicate their KYC status.

### 5.4. Universe View

- **Hierarchical Layout**: A clear, hierarchical view of the deal universe.
- **Problems Panel**: A panel highlights potential issues with the deal, categorized by severity.
- **Minimap**: A minimap provides an overview of the entire universe graph.

## 6. Visual Design

The Glass UI is characterized by its "glassmorphism" theme, which uses translucency and background blur to create a sense of depth and hierarchy.

- **Dark Theme**: The UI uses a dark color palette with accents of cyan, emerald, and amber.
- **Translucency**: Many UI elements, such as the sidebar and panels, have a translucent background with a backdrop blur effect.
- **Gradients**: Gradients are used to add visual interest to buttons and other elements.
- **Custom Icons**: A comprehensive set of custom SVG icons is used throughout the UI.

## 7. Recommendations for Redesign

Based on this analysis, here are several recommendations for the redesign of the PIVT Glass UI:

- **Componentization**: Break down the `PIVTGlass.tsx` file into smaller, more manageable components, each in its own file. This will improve code organization and reusability.
- **Centralized State Management**: Introduce a state management library like Zustand or Redux to manage the application state. This will simplify data flow and make the application easier to reason about.
- **API Integration**: Replace the hardcoded data with data fetched from a real API. This will make the application dynamic and allow it to display real-time information.
- **Performance Optimization**: The current implementation can be slow to load due to the large number of components and the use of complex SVG graphics. Consider using techniques like code splitting and lazy loading to improve performance.

## 8. Conclusion

The PIVT Glass UI is a visually impressive and feature-rich interface for the PIVT platform. Its modern design and interactive features provide a powerful tool for deal analysis and management. By addressing the architectural and performance issues outlined in this document, the Glass UI can be made even more robust, scalable, and maintainable, providing a solid foundation for future development.
