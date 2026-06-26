const DiseaseModule = {
  async submit(data) {
    return Api.submitDisease(data);
  },

  async getHistory() {
    return Api.getDiseaseHistory();
  },

  analyzeLeafImage(imageElement) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = imageElement.naturalWidth || imageElement.width;
    canvas.height = imageElement.naturalHeight || imageElement.height;
    ctx.drawImage(imageElement, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    let greenPixels = 0, brownPixels = 0, yellowPixels = 0, totalPixels = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (g > 80 && g > r * 1.1 && g > b * 1.1) greenPixels++;
      else if (r > 100 && g > 60 && g < r && b < 80) brownPixels++;
      else if (r > 150 && g > 150 && b < 100) yellowPixels++;
    }
    const greenRatio = greenPixels / totalPixels;
    const brownRatio = brownPixels / totalPixels;
    const yellowRatio = yellowPixels / totalPixels;
    let severity = 'HEALTHY', disease_name = 'Tanaman Sehat', confidence = 0.9;
    if (brownRatio > 0.15) { severity = 'SEVERE'; disease_name = 'Busuk Daun / Blight'; confidence = 0.7 + brownRatio; }
    else if (yellowRatio > 0.2) { severity = 'MILD'; disease_name = 'Klorosis / Hama Ringan'; confidence = 0.6 + yellowRatio; }
    else if (greenRatio < 0.4) { severity = 'MODERATE'; disease_name = 'Stres Tanaman'; confidence = 0.55; }
    return { disease_name, severity, confidence: Math.min(confidence, 0.95), recommendation: severity === 'HEALTHY' ? 'Tanaman dalam kondisi sehat.' : 'Segera lakukan penanganan lebih lanjut.' };
  }
};
