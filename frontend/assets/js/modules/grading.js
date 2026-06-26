const GradingModule = {
  async submit(data) {
    return Api.submitGrading(data);
  },

  async getHistory() {
    return Api.getGradingHistory();
  },

  renderGradeCircle(grade) {
    return `<div class="grade-circle grade-${grade}">${grade}</div>`;
  },

  analyzeImage(imageElement) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = imageElement.naturalWidth || imageElement.width;
    canvas.height = imageElement.naturalHeight || imageElement.height;
    ctx.drawImage(imageElement, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    let totalR = 0, totalG = 0, totalB = 0, totalBrightness = 0;
    const pixelCount = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      totalR += data[i]; totalG += data[i + 1]; totalB += data[i + 2];
      totalBrightness += (data[i] + data[i + 1] + data[i + 2]) / 3;
    }
    const avgR = Math.round(totalR / pixelCount);
    const avgG = Math.round(totalG / pixelCount);
    const avgB = Math.round(totalB / pixelCount);
    const avgBrightness = Math.round(totalBrightness / pixelCount);
    let grade = 'C';
    if (avgBrightness > 100 && avgG > avgR * 0.8 && avgG > avgB * 1.2) grade = 'A';
    else if (avgBrightness > 70) grade = 'B';
    return { grade, confidence: grade === 'A' ? 0.85 : grade === 'B' ? 0.7 : 0.5, color_analysis: { avgR, avgG, avgB, avgBrightness }, method: 'canvas' };
  }
};
