import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import * as turf from '@turf/turf';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Get all voronoi GeoJSON files
const files = fs.readdirSync(__dirname)
  .filter(file => file.startsWith('voronoi-cameras-') && file.endsWith('.geojson'))
  .sort();

console.log('Calculating average surface area for each voronoi feature collection...\n');

files.forEach(file => {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  
  if (data.type === 'FeatureCollection' && data.features) {
    const surfaces = data.features.map(feature => turf.area(feature));
    const averageArea = surfaces.reduce((sum, area) => sum + area, 0) / surfaces.length;
    const averageAreaKm2 = parseFloat((averageArea / 1_000_000).toFixed(4));
    
    const year = file.match(/\d{4}/)[0];
    
    if (!data.properties) {
      data.properties = {};
    }
    
    // Remove old statistics if it exists
    delete data.properties.statistics;
    
    data.properties.averageAreaKm2 = averageAreaKm2;
    
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
    
    console.log(`${year}: ${averageAreaKm2} km²`);
  }
});
