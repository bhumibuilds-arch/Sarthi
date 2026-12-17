# FloodWatch NDRF — Space-Based Flood Inundation Mapping

A clean, lightweight, and functional web prototype built for the hackathon project: **"Space-Based Flood Inundation Mapping for NDRF"**.

---

## 1. Project Objective
**FloodWatch NDRF** assists the National Disaster Response Force (NDRF) and district disaster management authorities in identifying flood-affected regions using space-based Earth Observation (EO) satellite imagery. It provides:
- Visualized flood inundation zones (severe & moderate depth).
- Monitored settlements and stranded populations at risk.
- Pre-positioned NDRF rescue assets and boat launch staging points.
- Satellite image analysis interface (Synthetic Aperture Radar & Multispectral Optical).
- Automated generation of downloadable Situation Assessment Reports (SITREP).

> **Data Notice:** This prototype uses clearly designated demonstration layers and synthetic SAR backscatter / NDWI indices to illustrate operational workflows without requiring proprietary military/live API keys.

---

## 2. Key Features

### 🗺️ Interactive Flood Inundation Map
- **Engine:** Built with Leaflet & OpenStreetMap.
- **Regions Supported:** 
  1. *Assam* — Brahmaputra River Basin (Morigaon & Kaziranga Sector)
  2. *Bihar* — Ganga & Gandak Confluence (Patna & Vaishali Sector)
  3. *Odisha* — Mahanadi Delta (Cuttack & Kendrapada Sector)
  4. *Kerala* — Periyar Basin (Aluva & North Paravur Sector)
- **Visual Color Coding:**
  - 🔵 **Blue:** Normal Water Course / River Channel
  - 🟠 **Orange:** Moderate Inundation (0.5m – 1.5m water depth)
  - 🔴 **Red:** Severe Inundation (> 1.5m water depth)
  - 🟢 **Green:** Safe Relief Staging Hubs & Shelters
  - 📍 **Markers:** Affected settlements and boat deployment points with interactive click popups.
- **Layer Controls:** Toggle flood polygons, settlements, and rescue hubs; switch between Street Map and Satellite basemaps.

### 📊 Three Compact Summary Indicators
Above the map, three real-time indicators display:
1. **Estimated Flood-Affected Area (km²)**
2. **Flood Severity Level** (High / Moderate / Low)
3. **Number of Potentially Affected Settlements**

### 🛰️ Satellite Image Analysis (SAR / Optical)
- Test with **built-in zero-setup presets**:
  - *Sentinel-1 C-Band SAR* (Radar Backscatter showing smooth specular water bounce)
  - *Landsat-8 Multispectral Flood Scene* (True-color overflowing river)
- Or **upload any custom satellite image** (PNG, JPG, WebP).
- Click **"Analyze Image"** to execute the simulated pixel-extraction pipeline (radiometric calibration, speckle filtering, NDWI calculation).
- View **Extracted Inundation Mask** overlay and detected coverage metrics.

### 🔔 Flood Severity & Early Alerts Panel
- Clean, compact feed showing high-risk warnings, river gauge advisories, and catchment rainfall forecasts.

### 🚤 Rescue & Evacuation Decision Support
- Prioritized list of affected habitations, population estimates, and road submergence status.
- Listing of staged NDRF Gemini motorboats, medical depots, and safe shelter capacities.
- Short operational directive tailored to the region's assessed severity level.

### 📄 Downloadable NDRF Situation Report (SITREP)
- Click **"Generate Report"** to view the official-style NDRF Assessment Report.
- **Download (.txt)** file instantly to disk.
- **Print / Save as PDF** via standard browser print layout.

---

## 3. How to Run the Application

### Prerequisites
- Node.js (v18+ recommended)
- Windows / macOS / Linux

### Installation & Launch
```bash
# 1. Navigate to project directory
cd c:\Users\rajes\Desktop\sarthi

# 2. Dependencies are already installed. (If running fresh, use: npm install)

# 3. Start development server
npm run dev -- --host 127.0.0.1 --port 5173
```
Open **[http://127.0.0.1:5173/](http://127.0.0.1:5173/)** in your web browser.

---

## 4. Hackathon Judges Demonstration Workflow (3-Minute Pitch)

1. **Introduction (30s):**
   - Point out the clean NDRF header, the active system status badge, and the project objective: bridging raw satellite observation data with frontline NDRF rescue planning.
   - Explain the 3 core summary indicators: *Affected Area (km²)*, *Flood Severity*, and *Settlements at Risk*.

2. **Interactive Flood Mapping (60s):**
   - Switch between **Assam** and **Bihar** using the Region dropdown in the top header.
   - Point out how the map flies to the coordinates, repaints the river channel in blue, and overlays moderate (orange) and severe (red) inundation zones.
   - Click a flood polygon to show the water depth popup; click a settlement to display the evacuation urgency.
   - Toggle the **"Satellite Map"** button in the map toolbar to demonstrate high-resolution satellite imagery baselayers.

3. **Satellite Image Analysis (45s):**
   - Click the **"Satellite Image Analysis"** tab in the sub-navigation.
   - Select the **"Sentinel-1 C-Band SAR"** preset (or upload a test image).
   - Click **"Analyze Image"** to demonstrate the simulated water index extraction pipeline.
   - Toggle between **"Original Scene"** and **"Extracted Inundation Mask"** to show the detected water extent.

4. **Rescue Support & Situation Report (45s):**
   - Scroll down to the **Rescue Support** section to show the suggested operational directive and the table of cut-off settlements.
   - Click **"Generate Report"** in the top navigation.
   - Show the official NDRF SITREP modal, click **"Download (.txt)"** to show instant file generation, and emphasize that the prototype is structured to connect seamlessly to live ISRO Bhuvan / Copernicus SAR data feeds.

---

## 5. Team

Built with heart, late-night energy, and incredible teamwork alongside two truly amazing teammates:

- **Kritika Goyal** — An extraordinary teammate whose dedication, sharp thinking, and unwavering support kept the momentum strong from start to finish. Always ready to jump in, solve problems with calm clarity, and lift the whole team up.
- **Ruchika Parashar** — A wonderfully creative and dependable teammate whose positivity, attention to detail, and collaborative spirit made every step of building this project a joy. Always bringing fresh energy and making hard challenges feel effortless.

*Grateful to have built FloodWatch NDRF together — couldn't have asked for better teammates!* 🌟
