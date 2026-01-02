// Light Meter Service - Uses device camera to measure ambient light
// Uses HTML5 getUserMedia API - No Capacitor plugin required!

class LightMeterService {
  constructor() {
    this.measurements = [];
    this.stream = null;
  }

  /**
   * Capture a light measurement using the device camera
   * @param {string} timeOfDay - 'morning', 'midday', or 'evening'
   * @returns {Promise<Object>} - Light measurement data
   */
  async measureLight(timeOfDay = 'unknown') {
    try {
      // Get access to camera
      if (!this.stream) {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' }, // Use back camera
          audio: false,
        });
      }

      // Create video element to capture frame
      const video = document.createElement('video');
      video.srcObject = this.stream;
      video.setAttribute('playsinline', 'true'); // Required for iOS
      await video.play();

      // Wait a moment for camera to adjust
      await new Promise(resolve => setTimeout(resolve, 500));

      // Capture a frame
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 100;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Analyze brightness
      const lightLevel = this.analyzeCanvasBrightness(ctx, canvas.width, canvas.height);

      const measurement = {
        timeOfDay,
        lightLevel, // 0-255 (brightness)
        luxEstimate: this.convertBrightnessToLux(lightLevel),
        timestamp: new Date().toISOString(),
        recommendation: this.getLightRecommendation(lightLevel),
      };

      this.measurements.push(measurement);
      
      return measurement;
    } catch (error) {
      console.error('Light measurement error:', error);
      // Clean up stream on error
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
        this.stream = null;
      }
      throw error;
    }
  }

  /**
   * Analyze canvas brightness directly from context
   */
  analyzeCanvasBrightness(ctx, width, height) {
    try {
      // Get image data
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;
      
      // Calculate average brightness (grayscale)
      let totalBrightness = 0;
      const pixelCount = width * height;
      
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        
        // Calculate relative luminance (perceived brightness)
        const brightness = 0.299 * r + 0.587 * g + 0.114 * b;
        totalBrightness += brightness;
      }
      
      const averageBrightness = Math.round(totalBrightness / pixelCount);
      return averageBrightness;
    } catch (error) {
      console.error('Error analyzing brightness:', error);
      return 128; // Default medium brightness
    }
  }

  /**
   * Convert brightness (0-255) to estimated lux
   */
  convertBrightnessToLux(brightness) {
    if (brightness < 50) {
      return Math.round(brightness * 2); // 0-100 lux
    } else if (brightness < 100) {
      return Math.round(100 + (brightness - 50) * 8); // 100-500 lux
    } else if (brightness < 150) {
      return Math.round(500 + (brightness - 100) * 30); // 500-2000 lux
    } else if (brightness < 200) {
      return Math.round(2000 + (brightness - 150) * 160); // 2000-10000 lux
    } else {
      return Math.round(10000 + (brightness - 200) * 200); // 10000+ lux
    }
  }

  /**
   * Get light level recommendation based on brightness
   */
  getLightRecommendation(brightness) {
    if (brightness < 50) {
      return {
        level: 'Low light',
        description: 'Suitable for low-light plants like Snake Plant, ZZ Plant, Pothos',
        category: 'low',
      };
    } else if (brightness < 100) {
      return {
        level: 'Medium light',
        description: 'Good for most houseplants. Indirect bright light.',
        category: 'medium',
      };
    } else if (brightness < 150) {
      return {
        level: 'Bright indirect light',
        description: 'Perfect for light-loving plants like Monstera, Fiddle Leaf Fig',
        category: 'bright-indirect',
      };
    } else if (brightness < 200) {
      return {
        level: 'Bright light with some direct sun',
        description: 'Good for succulents, cacti, and sun-loving plants',
        category: 'bright-direct',
      };
    } else {
      return {
        level: 'Direct sunlight',
        description: 'Full sun - excellent for cacti, succulents, and outdoor plants',
        category: 'full-sun',
      };
    }
  }

  /**
   * Get all measurements for a location
   */
  getMeasurements() {
    return this.measurements;
  }

  /**
   * Calculate average light level from multiple measurements
   */
  getAverageLightLevel() {
    if (this.measurements.length === 0) return null;
    
    const sum = this.measurements.reduce((acc, m) => acc + m.lightLevel, 0);
    const avgBrightness = sum / this.measurements.length;
    const avgLux = this.convertBrightnessToLux(avgBrightness);
    
    return {
      averageBrightness: Math.round(avgBrightness),
      averageLux: avgLux,
      recommendation: this.getLightRecommendation(avgBrightness),
      measurementCount: this.measurements.length,
    };
  }

  /**
   * Get time-of-day analysis (morning, midday, evening)
   */
  getTimeOfDayAnalysis() {
    const morning = this.measurements.filter(m => m.timeOfDay === 'morning');
    const midday = this.measurements.filter(m => m.timeOfDay === 'midday');
    const evening = this.measurements.filter(m => m.timeOfDay === 'evening');

    const getAvg = (arr) => {
      if (arr.length === 0) return null;
      const sum = arr.reduce((acc, m) => acc + m.lightLevel, 0);
      return Math.round(sum / arr.length);
    };

    return {
      morning: {
        brightness: getAvg(morning),
        lux: morning.length > 0 ? this.convertBrightnessToLux(getAvg(morning)) : null,
        count: morning.length,
      },
      midday: {
        brightness: getAvg(midday),
        lux: midday.length > 0 ? this.convertBrightnessToLux(getAvg(midday)) : null,
        count: midday.length,
      },
      evening: {
        brightness: getAvg(evening),
        lux: evening.length > 0 ? this.convertBrightnessToLux(getAvg(evening)) : null,
        count: evening.length,
      },
    };
  }

  /**
   * Determine ideal watering frequency based on light levels
   */
  calculateWateringAdjustment(baseFrequency) {
    const avg = this.getAverageLightLevel();
    if (!avg) return baseFrequency;

    if (avg.averageBrightness < 50) {
      return Math.round(baseFrequency * 1.2); // Water less often
    } else if (avg.averageBrightness < 100) {
      return baseFrequency; // Normal
    } else if (avg.averageBrightness < 150) {
      return Math.round(baseFrequency * 0.9); // Water more often
    } else {
      return Math.round(baseFrequency * 0.8); // Water much more often
    }
  }

  /**
   * Clear all measurements
   */
  clearMeasurements() {
    this.measurements = [];
  }

  /**
   * Stop camera stream
   */
  stopCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
  }

  /**
   * Save measurements to local storage
   */
  saveMeasurements(plantId) {
    try {
      const key = `lightMeasurements_${plantId}`;
      localStorage.setItem(key, JSON.stringify(this.measurements));
    } catch (error) {
      console.error('Error saving measurements:', error);
    }
  }

  /**
   * Load measurements from local storage
   */
  loadMeasurements(plantId) {
    try {
      const key = `lightMeasurements_${plantId}`;
      const data = localStorage.getItem(key);
      if (data) {
        this.measurements = JSON.parse(data);
      }
    } catch (error) {
      console.error('Error loading measurements:', error);
    }
  }

  /**
   * Check if camera is supported
   */
  isCameraSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }
}

// Create singleton instance
const lightMeterService = new LightMeterService();

export default lightMeterService;
