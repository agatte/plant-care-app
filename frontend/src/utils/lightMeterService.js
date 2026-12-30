import { gardenDay, gardenTimeZone } from './plantHelpers';

const clock = new Intl.DateTimeFormat('en-US', { hourCycle: 'h23', hour: '2-digit', timeZone: gardenTimeZone });
const periods = ['morning', 'midday', 'evening', 'night'];

export function lightPeriod(timestamp, daylight) {
  const hour = Number(clock.format(new Date(timestamp)));
  const rise = Date.parse(daylight?.sunriseAt);
  const set = Date.parse(daylight?.sunsetAt);
  const valid = rise < set && gardenDay(rise) === gardenDay(timestamp);
  const atNight = valid ? +new Date(timestamp) < rise || +new Date(timestamp) >= set : hour < 6 || hour >= 21;
  return atNight ? 'night' : hour < 11 ? 'morning' : hour < 15 ? 'midday' : 'evening';
}

class LightMeterService {
  stream = null;
  capture = 0;

  async measureLight(daylight) {
    const capture = ++this.capture;
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' }, audio: false,
    });
    try {
      if (capture !== this.capture) throw new Error('Measurement cancelled');
      this.stream = stream;
      const video = document.createElement('video');
      video.srcObject = stream;
      video.setAttribute('playsinline', 'true');
      video.muted = true;
      await video.play();
      await new Promise(resolve => setTimeout(resolve, 500));
      if (capture !== this.capture || !video.videoWidth || !video.videoHeight) throw new Error('No camera image');
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 100;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const lightLevel = this.analyzeCanvasBrightness(ctx, canvas.width, canvas.height);
      const timestamp = new Date().toISOString();
      return {
        timeOfDay: lightPeriod(timestamp, daylight), timestamp, lightLevel,
        luxEstimate: this.convertBrightnessToLux(lightLevel),
        recommendation: this.getLightRecommendation(lightLevel),
      };
    } finally {
      stream.getTracks().forEach(track => track.stop());
      if (this.stream === stream) this.stream = null;
    }
  }

  /**
   * Analyze canvas brightness directly from context
   */
  analyzeCanvasBrightness(ctx, width, height) {
    // A missing frame cannot be interpreted as a light level.
    const { data } = ctx.getImageData(0, 0, width, height);
    if (!data.length || data.length !== width * height * 4) throw new Error('No camera image. Try again.');
    let total = 0;
    for (let i = 0; i < data.length; i += 4) {
      total += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    }
    return Math.round(total / (width * height));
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

  // One estimate per actual time period on this pot's garden day. A retake replaces
  // that period instead of counting one visit as morning, midday and evening.
  summarize(sample, saved, daylight) {
    const measurements = {};
    const timeOfDay = {};
    for (const period of periods) {
      // Keep after-dark lamp estimates separate from the day's window readings.
      if ((period === 'night') !== (sample.timeOfDay === 'night')) continue;
      const prior = saved?.measurements?.[period];
      const sameDay = Number.isFinite(Date.parse(prior?.timestamp)) &&
        gardenDay(prior.timestamp) === gardenDay(sample.timestamp) && lightPeriod(prior.timestamp, daylight) === period;
      const reading = period === sample.timeOfDay ? sample : sameDay ? prior : null;
      if (!Number.isFinite(reading?.lightLevel)) continue;
      measurements[period] = reading;
      timeOfDay[period] = { brightness: reading.lightLevel, lux: this.convertBrightnessToLux(reading.lightLevel), count: 1 };
    }
    const values = Object.values(measurements);
    const brightness = values.reduce((total, item) => total + item.lightLevel, 0) / values.length;
    const average = {
      averageBrightness: Math.round(brightness), averageLux: this.convertBrightnessToLux(brightness),
      recommendation: this.getLightRecommendation(brightness), measurementCount: values.length,
    };
    return { measurements, analysis: { average, timeOfDay }, lightLevel: average.recommendation.level };
  }

  stopCamera() {
    this.capture++;
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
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
