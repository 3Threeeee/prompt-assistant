const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// 创建输出目录
const outputDir = path.join(__dirname, '..', 'dist', 'icons');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// SVG 图标内容 - PromptFlow 品牌图标
const svgContent = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <!-- 背景圆角矩形 -->
  <rect x="0" y="0" width="128" height="128" rx="24" ry="24" fill="#f97316"/>
  
  <!-- 流动曲线 -->
  <path d="M28 64 Q44 40, 64 64 T100 64" 
        stroke="white" 
        stroke-width="8" 
        fill="none" 
        stroke-linecap="round"
        stroke-linejoin="round"/>
  
  <!-- 中心点 -->
  <circle cx="64" cy="64" r="6" fill="white"/>
  
  <!-- 端点 -->
  <circle cx="28" cy="64" r="4" fill="white"/>
  <circle cx="100" cy="64" r="4" fill="white"/>
  
  <!-- 装饰小点 -->
  <circle cx="46" cy="52" r="2.5" fill="white" opacity="0.8"/>
  <circle cx="82" cy="76" r="2.5" fill="white" opacity="0.8"/>
</svg>
`;

// 生成不同尺寸的图标
const sizes = [16, 32, 48, 128];

async function generateIcons() {
  for (const size of sizes) {
    const outputPath = path.join(outputDir, `icon${size}.png`);
    
    await sharp(Buffer.from(svgContent))
      .resize(size, size, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .png({
        compressionLevel: 9,
        adaptiveFiltering: true,
        force: true
      })
      .toFile(outputPath);
    
    console.log(`✓ Generated: icon${size}.png (${size}x${size})`);
  }
  
  console.log('\n✅ All icons generated successfully!');
  console.log(`📁 Output directory: ${outputDir}`);
}

generateIcons().catch(err => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
