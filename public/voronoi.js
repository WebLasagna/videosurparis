/**
 * Voronoi Cell Generator for Paris Video Protection Cameras
 * Generates Voronoi diagrams for cameras by year (2013-2023)
 */

// Import Turf.js for geospatial operations and Voronoi generation
// Make sure to include Turf.js in your HTML: <script src="https://unpkg.com/@turf/turf@6/turf.min.js"></script>

class CameraVoronoiGenerator {
  constructor() {
    this.cameras = null;
    this.bounds = {
      // Paris bounds (approximate) - will be converted to bounding box polygon
      minLng: 2.224,
      maxLng: 2.47,
      minLat: 48.815,
      maxLat: 48.902
    };
  }

  /**
   * Load cameras data from JSON file
   */
  async loadCameras() {
    try {
      const response = await fetch('/public/cameras-2025.json');
      this.cameras = await response.json();
      console.log(`Loaded ${this.cameras.length} cameras`);
      return this.cameras;
    } catch (error) {
      console.error('Error loading cameras:', error);
      throw error;
    }
  }

  /**
   * Filter cameras by commissioning year
   */
  getCamerasByYear(year) {
    if (!this.cameras) {
      throw new Error('Cameras not loaded. Call loadCameras() first.');
    }

    return this.cameras.filter(camera => {
      if (!camera.commissioning || !camera.coords) return false;
      
      const commissioningYear = new Date(camera.commissioning).getFullYear();
      return commissioningYear <= year;
    });
  }

  /**
   * Generate Voronoi diagram for a given year
   */
  generateVoronoiForYear(year) {
    const cameras = this.getCamerasByYear(year);
    
    if (cameras.length === 0) {
      console.warn(`No cameras found for year ${year}`);
      return null;
    }

    console.log(`Generating Voronoi for ${year} with ${cameras.length} cameras`);

    // Create GeoJSON points for cameras
    const points = turf.featureCollection(
      cameras.map(camera => {
        const point = turf.point([camera.coords[0], camera.coords[1]], {
          cameraId: camera.id,
          number: camera.number,
          address: camera.address,
          commissioning: camera.commissioning,
          postalCode: camera.postalCode,
          type: camera.type,
          year: year
        });
        return point;
      })
    );

    // Create bounding box for Paris
    const bbox = [
      this.bounds.minLng,
      this.bounds.minLat,
      this.bounds.maxLng,
      this.bounds.maxLat
    ];

    try {
      // Generate Voronoi diagram using Turf.js
      const voronoiPolygons = turf.voronoi(points, { bbox });
      
      if (!voronoiPolygons || !voronoiPolygons.features) {
        console.warn(`Failed to generate Voronoi for year ${year}`);
        return null;
      }

      // Add year property to each feature
      voronoiPolygons.features.forEach(feature => {
        if (feature.properties) {
          feature.properties.year = year;
        }
      });

      return {
        type: "FeatureCollection",
        properties: {
          year: year,
          cameraCount: cameras.length,
          generatedAt: new Date().toISOString()
        },
        features: voronoiPolygons.features
      };
    } catch (error) {
      console.error(`Error generating Voronoi for year ${year}:`, error);
      return null;
    }
  }

  /**
   * Generate Voronoi diagrams for all years from 2013 to 2023
   */
  async generateAllYears() {
    if (!this.cameras) {
      await this.loadCameras();
    }

    const results = {};
    const years = [];
    
    // Generate for each year from 2013 to 2023
    for (let year = 2013; year <= 2023; year++) {
      try {
        const voronoi = this.generateVoronoiForYear(year);
        if (voronoi && voronoi.features.length > 0) {
          results[year] = voronoi;
          years.push(year);
          console.log(`✓ Generated Voronoi for ${year}: ${voronoi.features.length} cells`);
        } else {
          console.log(`⚠ No data for ${year}`);
        }
      } catch (error) {
        console.error(`Error generating Voronoi for ${year}:`, error);
      }
    }

    return {
      years: years,
      data: results,
      summary: {
        totalYears: years.length,
        yearRange: `${Math.min(...years)}-${Math.max(...years)}`,
        generatedAt: new Date().toISOString()
      }
    };
  }

  /**
   * Download a GeoJSON file
   */
  downloadGeoJSON(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Generate and download all Voronoi diagrams
   */
  async generateAndDownload() {
    console.log('Starting Voronoi generation for all years...');
    
    const allData = await this.generateAllYears();
    
    // Download individual year files
    for (const [year, data] of Object.entries(allData.data)) {
      this.downloadGeoJSON(data, `voronoi-cameras-${year}.geojson`);
    }
    
    // Download combined file
    this.downloadGeoJSON(allData, 'voronoi-cameras-all-years.json');
    
    console.log('✓ All Voronoi diagrams generated and downloaded!');
    console.log('Summary:', allData.summary);
    
    return allData;
  }

  /**
   * Get statistics about camera distribution by year
   */
  async getCameraStats() {
    if (!this.cameras) {
      await this.loadCameras();
    }

    const stats = {};
    
    for (let year = 2013; year <= 2023; year++) {
      const cameras = this.getCamerasByYear(year);
      stats[year] = {
        total: cameras.length,
        newThisYear: this.cameras.filter(camera => {
          if (!camera.commissioning) return false;
          const commissioningYear = new Date(camera.commissioning).getFullYear();
          return commissioningYear === year;
        }).length
      };
    }
    
    return stats;
  }
}

// Usage example and initialization
const voronoiGenerator = new CameraVoronoiGenerator();

// Function to run the generation
async function generateVoronoiDiagrams() {
  try {
    // Show camera statistics first
    console.log('Camera Statistics by Year:');
    const stats = await voronoiGenerator.getCameraStats();
    console.table(stats);
    
    // Generate and download all Voronoi diagrams
    const result = await voronoiGenerator.generateAndDownload();
    
    return result;
  } catch (error) {
    console.error('Error generating Voronoi diagrams:', error);
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CameraVoronoiGenerator;
}

// Make available globally
if (typeof window !== 'undefined') {
  window.CameraVoronoiGenerator = CameraVoronoiGenerator;
  window.generateVoronoiDiagrams = generateVoronoiDiagrams;
}

console.log('Voronoi Generator loaded. Call generateVoronoiDiagrams() to start generation.');
