import { generateTileTextures } from './tileTextures.js';
import {
  generatePlayerTextures,
  generateNodeTextures,
  generateBuildingTextures,
  generateFxTextures
} from './entityTextures.js';

export function generateAllTextures(scene) {
  generateTileTextures(scene);
  generatePlayerTextures(scene);
  generateNodeTextures(scene);
  generateBuildingTextures(scene);
  generateFxTextures(scene);
}
