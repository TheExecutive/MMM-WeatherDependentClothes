/* Magic Mirror
 * Module: MMM-WeatherDependentClothes
 *
 * Original module by fruestueck, based on MagicMirror's weather module.
 *
 * Improvements:
 * - Independent main and extended forecast summaries
 * - Day/night awareness through OpenWeatherMap forecast data
 * - Optional timeOfDay and feelsLike preference conditions
 * - Safer request, timer, and weather-data handling
 * - Duplicate-icon prevention
 * - Clearer debug logging
 */
Module.register("MMM-WeatherDependentClothes", {
	defaults: {
		lang: config.language,

		appid: "",

		// locationID takes precedence over location when both are supplied.
		location: "Jacksonville,FL",
		locationID: "4160021",

		apiVersion: "2.5",
		apiBase: "https://api.openweathermap.org/data/",
		apiWeatherEndpoint: "forecast",

		/*
		 * OpenWeatherMap's forecast normally uses three-hour entries.
		 *
		 * Main group:
		 * The first forecast entry, representing approximately the next
		 * three hours.
		 *
		 * Extended group:
		 * The following three entries, representing approximately the
		 * following nine hours.
		 */
		forecastResultLimit: 1,
		forecastResultLimitExtended: 3,

		logForecastResults: false,

		units: config.units,
		updateInterval: 20 * 60 * 1000,
		animationSpeed: 3000,
		retryDelay: 4500,
		initialLoadDelay: 1000,
		requestTimeout: 15 * 1000,

		iconPath: "icons/",
		iconScale: 1,
		iconSize: 64,
		iconSeperator: "extendedForecastSymbol00",

		/*
		 * Supported condition properties:
		 *
		 * temp_min / temp_max
		 * feelsLike_min / feelsLike_max
		 * weather
		 * timeOfDay: "day", "night", or an array of either
		 * windSpeed_min / windSpeed_max
		 * rainfall_min / rainfall_max
		 * cloudDensity_min / cloudDensity_max
		 *
		 * Minimum values are inclusive.
		 * Maximum values are exclusive.
		 *
		 * Temperature and wind values use config.units.
		 * Rainfall is always measured in millimeters.
		 */
		preferences: [
			{
				name: "Freezing",
				icon: "cold",
				conditions: {
					temp_max: 32
				}
			},
			{
				name: "Heavy Rain",
				icon: "wet",
				conditions: {
					rainfall_min: 8
				}
			},
			{
				name: "Strong Wind",
				icon: "wind",
				conditions: {
					windSpeed_min: 20
				}
			},

			/*
			 * Footwear
			 */
			{
				name: "Day Shoes",
				icon: "shoes",
				conditions: {
					timeOfDay: "day",
					temp_max: 82
				}
			},
			{
				name: "Day Sandals",
				icon: "sandals",
				conditions: {
					timeOfDay: "day",
					temp_min: 82
				}
			},
			{
				name: "Night Shoes",
				icon: "shoes",
				conditions: {
					timeOfDay: "night",
					temp_max: 86
				}
			},
			{
				name: "Hot Night Sandals",
				icon: "sandals",
				conditions: {
					timeOfDay: "night",
					temp_min: 86
				}
			},

			/*
			 * Lower body
			 */
			{
				name: "Warm Pants",
				icon: "pants-cold",
				conditions: {
					temp_max: 50
				}
			},
			{
				name: "Pants",
				icon: "pants",
				conditions: {
					temp_min: 50,
					temp_max: 72
				}
			},
			{
				name: "Night Pants",
				icon: "pants",
				conditions: {
					timeOfDay: "night",
					temp_min: 72,
					temp_max: 82
				}
			},
			{
				name: "Day Shorts",
				icon: "shorts",
				conditions: {
					timeOfDay: "day",
					temp_min: 72
				}
			},
			{
				name: "Hot Night Shorts",
				icon: "shorts",
				conditions: {
					timeOfDay: "night",
					temp_min: 82
				}
			},

			/*
			 * Upper body
			 */
			{
				name: "Heavy Coat",
				icon: "jacket-cold",
				conditions: {
					temp_max: 45
				}
			},
			{
				name: "Light Jacket",
				icon: "jacket",
				conditions: {
					temp_min: 45,
					temp_max: 55,
					rainfall_max: 2
				}
			},
			{
				name: "Rain Jacket",
				icon: "jacket-wet",
				conditions: {
					rainfall_min: 2,
					rainfall_max: 8
				}
			},
			{
				name: "Pullover",
				icon: "hoodie",
				conditions: {
					temp_min: 55,
					temp_max: 64
				}
			},
			{
				name: "Long Sleeve Shirt",
				icon: "shirt",
				conditions: {
					temp_min: 64,
					temp_max: 72
				}
			},
			{
				name: "Cool Night Long Sleeve Shirt",
				icon: "shirt",
				conditions: {
					timeOfDay: "night",
					temp_min: 72,
					temp_max: 76
				}
			},
			{
				name: "Day Short Sleeve Shirt",
				icon: "shirt-t",
				conditions: {
					timeOfDay: "day",
					temp_min: 72,
					temp_max: 88
				}
			},
			{
				name: "Night Short Sleeve Shirt",
				icon: "shirt-t",
				conditions: {
					timeOfDay: "night",
					temp_min: 76
				}
			},
			{
				name: "Day Tank Top",
				icon: "tanktop",
				conditions: {
					timeOfDay: "day",
					temp_min: 88
				}
			},

			/*
			 * Rain accessories
			 */
			{
				name: "Umbrella",
				icon: "umbrella2",
				conditions: {
					rainfall_min: 0.5,
					rainfall_max: 2
				}
			},

			/*
			 * Daytime-only accessories
			 */
			{
				name: "Sunglasses",
				icon: "sunglasses",
				conditions: {
					timeOfDay: "day",
					weather: "clear"
				}
			},
			{
				name: "Sunglasses - Light Clouds",
				icon: "sunglasses",
				conditions: {
					timeOfDay: "day",
					weather: "clouds",
					cloudDensity_max: 50
				}
			}
		]
	},

	getTranslations: function() {
		return false;
	},

	start: function() {
		Log.info(`Starting module: ${this.name}`);

		this.temperature = [null, null];
		this.feelsLike = [null, null];

		this.temperatureMin = [null, null];
		this.temperatureMax = [null, null];

		this.weatherType = ["", ""];
		this.weatherDescription = ["", ""];

		this.timeOfDay = ["day", "day"];

		this.windSpeed = [0, 0];
		this.rainfall = [0, 0];
		this.cloudDensity = [0, 0];

		this.hasExtendedForecast = false;
		this.loaded = false;
		this.updateTimer = null;

		this.scheduleUpdate(this.config.initialLoadDelay);
	},

	getDom: function() {
		const wrapper = document.createElement("div");

		if (!this.config.appid) {
			wrapper.innerHTML =
				`Missing appid of openweathermap.org in the config for module: ${this.name}.`;

			return wrapper;
		}

		if (!this.loaded) {
			wrapper.innerHTML = this.translate("LOADING");
			return wrapper;
		}

		const forecast = document.createElement("div");
		const forecastExtended = document.createElement("div");

		forecast.style.display = "inline";
		forecastExtended.style.display = "inline";

		const displayedMainIcons = new Set();
		const displayedExtendedIcons = new Set();

		for (const cloth of this.config.preferences) {
			if (!cloth || !cloth.icon) {
				continue;
			}

			const conditions = cloth.conditions || {};

			const mainMatch =
				this.matchesConditions(conditions, 0);

			const extendedMatch =
				this.hasExtendedForecast &&
				this.matchesConditions(conditions, 1);

			if (
				mainMatch &&
				!displayedMainIcons.has(cloth.icon)
			) {
				forecast.appendChild(
					this.createClothingIcon(cloth)
				);

				displayedMainIcons.add(cloth.icon);
			} else if (
				extendedMatch &&
				!displayedExtendedIcons.has(cloth.icon) &&
				!displayedMainIcons.has(cloth.icon)
			) {
				forecastExtended.appendChild(
					this.createClothingIcon(cloth)
				);

				displayedExtendedIcons.add(cloth.icon);
			}
		}

		wrapper.appendChild(forecast);

		if (forecastExtended.children.length > 0) {
			const separator = document.createElement("img");

			separator.src =
				this.data.path +
				this.config.iconPath +
				this.config.iconSeperator +
				".png";

			separator.alt = "Extended forecast";

			separator.style.height =
				`${this.config.iconScale * this.config.iconSize}px`;

			separator.style.width = "auto";
			separator.style.display = "inline";
			separator.style.padding = "0 5px";

			wrapper.appendChild(separator);
			wrapper.appendChild(forecastExtended);
		}

		return wrapper;
	},

	createClothingIcon: function(cloth) {
		const image = document.createElement("img");

		image.src =
			this.data.path +
			this.config.iconPath +
			cloth.icon +
			".png";

		image.alt = `[${cloth.name || cloth.icon}]`;
		image.title = cloth.name || cloth.icon;

		if (this.config.iconScale !== 1) {
			image.style.height =
				`${this.config.iconScale * this.config.iconSize}px`;

			image.style.width = "auto";
		}

		return image;
	},

	matchesConditions: function(condition, forecastIndex) {
		if (
			forecastIndex === 1 &&
			!this.hasExtendedForecast
		) {
			return false;
		}

		const temperature =
			Number(this.temperature[forecastIndex]);

		const feelsLike =
			Number(this.feelsLike[forecastIndex]);

		const windSpeed =
			Number(this.windSpeed[forecastIndex]);

		const rainfall =
			Number(this.rainfall[forecastIndex]);

		const cloudDensity =
			Number(this.cloudDensity[forecastIndex]);

		if (
			!this.matchesRange(
				temperature,
				condition.temp_min,
				condition.temp_max
			)
		) {
			return false;
		}

		if (
			!this.matchesRange(
				feelsLike,
				condition.feelsLike_min,
				condition.feelsLike_max
			)
		) {
			return false;
		}

		if (
			!this.matchesRange(
				windSpeed,
				condition.windSpeed_min,
				condition.windSpeed_max
			)
		) {
			return false;
		}

		if (
			!this.matchesRange(
				rainfall,
				condition.rainfall_min,
				condition.rainfall_max
			)
		) {
			return false;
		}

		if (
			!this.matchesRange(
				cloudDensity,
				condition.cloudDensity_min,
				condition.cloudDensity_max
			)
		) {
			return false;
		}

		if (
			typeof condition.weather !== "undefined" &&
			!this.matchesNamedValue(
				this.weatherType[forecastIndex],
				condition.weather
			)
		) {
			return false;
		}

		if (
			typeof condition.timeOfDay !== "undefined" &&
			!this.matchesNamedValue(
				this.timeOfDay[forecastIndex],
				condition.timeOfDay
			)
		) {
			return false;
		}

		return true;
	},

	matchesRange: function(value, minimum, maximum) {
		if (typeof minimum !== "undefined") {
			if (
				!Number.isFinite(value) ||
				value < Number(minimum)
			) {
				return false;
			}
		}

		if (typeof maximum !== "undefined") {
			if (
				!Number.isFinite(value) ||
				value >= Number(maximum)
			) {
				return false;
			}
		}

		return true;
	},

	matchesNamedValue: function(actualValue, expectedValue) {
		const actual =
			String(actualValue || "").toLowerCase();

		const expectedValues =
			Array.isArray(expectedValue)
				? expectedValue
				: [expectedValue];

		return expectedValues.some((value) => {
			return (
				String(value || "").toLowerCase() === actual
			);
		});
	},

	getParams: function() {
		const params = [];

		if (this.config.locationID) {
			params.push(
				`id=${encodeURIComponent(this.config.locationID)}`
			);
		} else if (this.config.location) {
			params.push(
				`q=${encodeURIComponent(this.config.location)}`
			);
		} else {
			return null;
		}

		params.push(
			`units=${encodeURIComponent(this.config.units)}`
		);

		params.push(
			`lang=${encodeURIComponent(this.config.lang)}`
		);

		params.push(
			`APPID=${encodeURIComponent(this.config.appid)}`
		);

		const mainCount = Math.max(
			1,
			Number(this.config.forecastResultLimit) || 1
		);

		const extendedCount = Math.max(
			0,
			Number(
				this.config.forecastResultLimitExtended
			) || 0
		);

		params.push(`cnt=${mainCount + extendedCount}`);

		return `?${params.join("&")}`;
	},

	updateWeather: function() {
		if (!this.config.appid) {
			Log.error(`${this.name}: APPID not set.`);
			return;
		}

		const params = this.getParams();

		if (!params) {
			Log.error(
				`${this.name}: No location or locationID configured.`
			);

			this.scheduleUpdate(this.config.retryDelay);
			return;
		}

		const url =
			this.config.apiBase +
			this.config.apiVersion +
			"/" +
			this.config.apiWeatherEndpoint +
			params;

		const request = new XMLHttpRequest();

		request.open("GET", url, true);
		request.timeout = this.config.requestTimeout;

		request.onload = () => {
			if (request.status === 200) {
				try {
					this.processWeather(
						JSON.parse(request.responseText)
					);

					this.scheduleUpdate(
						this.config.updateInterval
					);
				} catch (error) {
					Log.error(
						`${this.name}: Could not parse weather response.`,
						error
					);

					this.scheduleUpdate(
						this.config.retryDelay
					);
				}
			} else if (request.status === 401) {
				Log.error(
					`${this.name}: Incorrect APPID.`
				);

				this.scheduleUpdate(
					this.config.retryDelay
				);
			} else {
				Log.error(
					`${this.name}: Weather request failed with HTTP ${request.status}.`
				);

				this.scheduleUpdate(
					this.config.retryDelay
				);
			}
		};

		request.onerror = () => {
			Log.error(
				`${this.name}: Could not load weather.`
			);

			this.scheduleUpdate(
				this.config.retryDelay
			);
		};

		request.ontimeout = () => {
			Log.error(
				`${this.name}: Weather request timed out.`
			);

			this.scheduleUpdate(
				this.config.retryDelay
			);
		};

		request.send();
	},

	processWeather: function(data) {
		if (
			!data ||
			!Array.isArray(data.list) ||
			data.list.length === 0
		) {
			Log.error(
				`${this.name}: Weather response did not contain forecast data.`
			);

			if (this.config.logForecastResults) {
				Log.log(data);
			}

			return;
		}

		const mainCount = Math.max(
			1,
			Number(this.config.forecastResultLimit) || 1
		);

		const extendedCount = Math.max(
			0,
			Number(
				this.config.forecastResultLimitExtended
			) || 0
		);

		const mainForecasts =
			data.list.slice(0, mainCount);

		const extendedForecasts =
			data.list.slice(
				mainCount,
				mainCount + extendedCount
			);

		const mainSummary =
			this.summarizeForecastWindow(
				mainForecasts,
				data.city
			);

		const extendedSummary =
			this.summarizeForecastWindow(
				extendedForecasts,
				data.city
			);

		if (!mainSummary) {
			Log.error(
				`${this.name}: Could not summarize the main forecast window.`
			);

			return;
		}

		this.hasExtendedForecast =
			Boolean(extendedSummary);

		this.temperature = [
			mainSummary.temperature,
			extendedSummary
				? extendedSummary.temperature
				: null
		];

		this.feelsLike = [
			mainSummary.feelsLike,
			extendedSummary
				? extendedSummary.feelsLike
				: null
		];

		this.temperatureMin = [
			mainSummary.temperatureMin,
			extendedSummary
				? extendedSummary.temperatureMin
				: null
		];

		this.temperatureMax = [
			mainSummary.temperatureMax,
			extendedSummary
				? extendedSummary.temperatureMax
				: null
		];

		this.weatherType = [
			mainSummary.weatherType,
			extendedSummary
				? extendedSummary.weatherType
				: ""
		];

		this.weatherDescription = [
			mainSummary.weatherDescription,
			extendedSummary
				? extendedSummary.weatherDescription
				: ""
		];

		this.timeOfDay = [
			mainSummary.timeOfDay,
			extendedSummary
				? extendedSummary.timeOfDay
				: mainSummary.timeOfDay
		];

		this.windSpeed = [
			mainSummary.windSpeed,
			extendedSummary
				? extendedSummary.windSpeed
				: 0
		];

		this.rainfall = [
			mainSummary.rainfall,
			extendedSummary
				? extendedSummary.rainfall
				: 0
		];

		this.cloudDensity = [
			mainSummary.cloudDensity,
			extendedSummary
				? extendedSummary.cloudDensity
				: 0
		];

		this.loaded = true;

		this.show(
			this.config.animationSpeed,
			{
				lockString: this.identifier
			}
		);

		this.updateDom(
			this.config.animationSpeed
		);

		if (this.config.logForecastResults) {
			Log.log(data);

			Log.log(
				`${this.name}: ` +
				`temperature=${this.temperature}, ` +
				`feelsLike=${this.feelsLike}, ` +
				`rain=${this.rainfall}mm, ` +
				`weather=${this.weatherType}, ` +
				`timeOfDay=${this.timeOfDay}, ` +
				`wind=${this.windSpeed}, ` +
				`clouds=${this.cloudDensity}%`
			);
		}
	},

	summarizeForecastWindow: function(forecasts, city) {
		if (
			!Array.isArray(forecasts) ||
			forecasts.length === 0
		) {
			return null;
		}

		const temperatures = [];
		const feelsLikeValues = [];

		const weatherCounts = new Map();
		const weatherDescriptions = new Map();
		const timeOfDayCounts = new Map();

		let rainfall = 0;
		let windSpeed = 0;
		let cloudDensity = 0;

		for (const forecast of forecasts) {
			if (forecast && forecast.main) {
				const temperature =
					Number(forecast.main.temp);

				if (Number.isFinite(temperature)) {
					temperatures.push(temperature);
				}

				const feelsLike =
					Number(forecast.main.feels_like);

				if (Number.isFinite(feelsLike)) {
					feelsLikeValues.push(feelsLike);
				}
			}

			if (forecast && forecast.rain) {
				const rain = Number(
					forecast.rain["3h"] ||
					forecast.rain["1h"] ||
					0
				);

				if (Number.isFinite(rain)) {
					rainfall += rain;
				}
			}

			if (forecast && forecast.wind) {
				const currentWind =
					Number(forecast.wind.speed);

				if (Number.isFinite(currentWind)) {
					windSpeed = Math.max(
						windSpeed,
						currentWind
					);
				}
			}

			if (forecast && forecast.clouds) {
				const clouds =
					Number(forecast.clouds.all);

				if (Number.isFinite(clouds)) {
					cloudDensity = Math.max(
						cloudDensity,
						clouds
					);
				}
			}

			const weather =
				this.getWeatherType(forecast);

			if (weather) {
				weatherCounts.set(
					weather,
					(weatherCounts.get(weather) || 0) + 1
				);

				if (
					!weatherDescriptions.has(weather)
				) {
					weatherDescriptions.set(
						weather,
						this.getWeatherDescription(
							forecast
						)
					);
				}
			}

			const period =
				this.getForecastTimeOfDay(
					forecast,
					city
				);

			timeOfDayCounts.set(
				period,
				(timeOfDayCounts.get(period) || 0) + 1
			);
		}

		if (temperatures.length === 0) {
			return null;
		}

		const temperatureMin =
			Math.min(...temperatures);

		const temperatureMax =
			Math.max(...temperatures);

		const temperature = this.roundOne(
			(temperatureMin + temperatureMax) / 2
		);

		const feelsLike =
			feelsLikeValues.length > 0
				? this.roundOne(
					(
						Math.min(...feelsLikeValues) +
						Math.max(...feelsLikeValues)
					) / 2
				)
				: temperature;

		const weatherType =
			this.getDominantValue(
				weatherCounts,
				this.getWeatherType(forecasts[0])
			);

		const timeOfDay =
			this.getDominantValue(
				timeOfDayCounts,
				this.getForecastTimeOfDay(
					forecasts[0],
					city
				)
			);

		return {
			temperature: temperature,
			feelsLike: feelsLike,

			temperatureMin:
				this.roundOne(temperatureMin),

			temperatureMax:
				this.roundOne(temperatureMax),

			weatherType: weatherType,

			weatherDescription:
				weatherDescriptions.get(weatherType) || "",

			timeOfDay: timeOfDay,

			windSpeed:
				this.roundOne(windSpeed),

			rainfall:
				this.roundOne(rainfall),

			cloudDensity:
				this.roundOne(cloudDensity)
		};
	},

	getWeatherType: function(forecast) {
		if (
			forecast &&
			Array.isArray(forecast.weather) &&
			forecast.weather[0] &&
			forecast.weather[0].main
		) {
			return String(
				forecast.weather[0].main
			).toLowerCase();
		}

		return "";
	},

	getWeatherDescription: function(forecast) {
		if (
			forecast &&
			Array.isArray(forecast.weather) &&
			forecast.weather[0] &&
			forecast.weather[0].description
		) {
			return String(
				forecast.weather[0].description
			);
		}

		return "";
	},

	getForecastTimeOfDay: function(forecast, city) {
		/*
		 * Preferred source: OpenWeatherMap's forecast sys.pod field.
		 * "d" means day and "n" means night.
		 */
		if (
			forecast &&
			forecast.sys &&
			(
				forecast.sys.pod === "d" ||
				forecast.sys.pod === "n"
			)
		) {
			return (
				forecast.sys.pod === "n"
					? "night"
					: "day"
			);
		}

		/*
		 * First fallback: the suffix on the weather icon.
		 */
		if (
			forecast &&
			Array.isArray(forecast.weather) &&
			forecast.weather[0] &&
			typeof forecast.weather[0].icon === "string"
		) {
			const icon =
				forecast.weather[0].icon.toLowerCase();

			if (icon.endsWith("n")) {
				return "night";
			}

			if (icon.endsWith("d")) {
				return "day";
			}
		}

		/*
		 * Final fallback: estimate from the forecast's local hour.
		 */
		const timestamp =
			Number(forecast && forecast.dt);

		const timezoneOffset =
			Number(city && city.timezone) || 0;

		if (Number.isFinite(timestamp)) {
			const localDate = new Date(
				(timestamp + timezoneOffset) * 1000
			);

			const localHour =
				localDate.getUTCHours();

			return (
				localHour >= 6 &&
				localHour < 18
					? "day"
					: "night"
			);
		}

		return "day";
	},

	getDominantValue: function(counts, fallback) {
		let dominantValue = fallback;
		let dominantCount = -1;

		for (const [value, count] of counts.entries()) {
			if (count > dominantCount) {
				dominantValue = value;
				dominantCount = count;
			}
		}

		return dominantValue;
	},

	roundOne: function(value) {
		return (
			Math.round(Number(value) * 10) / 10
		);
	},

	scheduleUpdate: function(delay) {
		const nextLoad =
			typeof delay !== "undefined" &&
			delay >= 0
				? delay
				: this.config.updateInterval;

		if (this.updateTimer) {
			clearTimeout(this.updateTimer);
		}

		this.updateTimer = setTimeout(
			() => {
				this.updateWeather();
			},
			nextLoad
		);
	}
});