"""sky.py: api.weather.gov for the headless runs, made up: reply(url, kind, now) -> the bytes of the two replies the page asks for (the grid of a place, then its hours), or None for no
answer. kind: wind, cold, snow, rain, cool, mild, hot, none, slow (cool, but late), real (the replies kept by net.py, asked for once). now: the page's clock, '2026-12-23T12:40'."""
import json, math, os, sys, pathlib, time
os.environ['TZ'] = 'America/New_York'; time.tzset()
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'nearby'))
import net
KIND = {'wind': (38, 45, 19, 5, 'Partly Sunny'), 'cold': (26, 36, 8, 0, 'Mostly Sunny'), 'snow': (24, 31, 10, 80, 'Snow Likely'), 'rain': (46, 51, 12, 85, 'Rain'), 'cool': (47, 53, 7, 5, 'Mostly Cloudy'), 'mild': (60, 69, 6, 0, 'Sunny'), 'hot': (77, 88, 5, 0, 'Sunny')} # least and most degrees F, miles an hour, chance of rain, in words


def reply(url, kind, now):
    if kind == 'none': return None
    if kind == 'real': return net.get('https://api.weather.gov/points/40.74,-73.99' if '/points/' in url else url)[0]
    if kind == 'slow': time.sleep(6)
    if '/points/' in url: return json.dumps({'properties': {'forecastHourly': 'https://api.weather.gov/gridpoints/OKX/34,43/forecast/hourly'}}).encode()
    lo, hi, wind, pop, says = KIND['cool' if kind == 'slow' else kind]; t0 = time.mktime(time.strptime(now[:13], '%Y-%m-%dT%H')); out = []
    iso = lambda t: time.strftime('%Y-%m-%dT%H:00:00', time.localtime(t)) + time.strftime('%z', time.localtime(t))[:3] + ':00'
    for i in range(30): out.append({'startTime': iso(t0 + 3600 * i), 'endTime': iso(t0 + 3600 * (i + 1)), 'temperature': round(lo + (hi - lo) * (0.5 + 0.5 * math.sin(i / 2.2))), 'temperatureUnit': 'F', 'probabilityOfPrecipitation': {'value': pop}, 'windSpeed': '%d mph' % wind, 'shortForecast': says, 'isDaytime': True})
    return json.dumps({'properties': {'periods': out}}).encode()
