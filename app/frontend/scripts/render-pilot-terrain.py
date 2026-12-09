"""Render a portable shaded relief from the public Mapzen Terrarium dataset."""

from io import BytesIO
import json
from math import ceil, floor, pi
from pathlib import Path
from urllib.request import urlopen

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from PIL import Image


def load_terrain(bounds):
    zoom = bounds["zoom"]
    first_x, first_y = floor(bounds["west"]), floor(bounds["north"])
    last_x, last_y = ceil(bounds["east"]), ceil(bounds["south"])
    mosaic = Image.new("RGB", ((last_x - first_x) * 256, (last_y - first_y) * 256))
    for tile_y in range(first_y, last_y):
        for tile_x in range(first_x, last_x):
            url = (
                "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/"
                f"{zoom}/{tile_x}/{tile_y}.png"
            )
            with urlopen(url, timeout=20) as response:
                tile = Image.open(BytesIO(response.read())).convert("RGB")
            if tile.size != (256, 256):
                raise ValueError(f"Unexpected tile size for {url}: {tile.size}")
            mosaic.paste(tile, ((tile_x - first_x) * 256, (tile_y - first_y) * 256))
    red, green, blue = np.asarray(mosaic, dtype=np.float64).transpose(2, 0, 1)
    return red * 256 + green + blue / 256 - 32768, first_x, first_y


def render(terrain, first_x, first_y, bounds, output):
    world_width = 2 * pi * 6378137
    latitude = np.arctan(np.sinh(pi * (1 - (bounds["north"] + bounds["south"]) / 2**bounds["zoom"])))
    pixel_spacing = world_width * np.cos(latitude) / (2**bounds["zoom"] * 256)
    slope_y, slope_x = np.gradient(terrain, pixel_spacing)
    shade = (0.707 + 0.5 * slope_x + 0.5 * slope_y) / np.sqrt(1 + slope_x**2 + slope_y**2)
    shade = np.clip(shade, 0, 1)
    bands = [3200, 3800, 4400, 5000, 5700, 6800]
    palette = [(157, 163, 166), (186, 190, 187), (203, 203, 193), (219, 213, 202), (234, 231, 219), (246, 243, 236)]
    base = np.stack([np.interp(terrain, bands, channel) for channel in zip(*palette)], axis=-1)
    tinted = np.clip(base * (0.7 + shade[..., None] * 0.36), 0, 255).astype(np.uint8)

    left = (bounds["west"] - first_x) * 256
    right = (bounds["east"] - first_x) * 256
    top = (bounds["north"] - first_y) * 256
    bottom = (bounds["south"] - first_y) * 256
    width = 920
    height = round(width * (bottom - top) / (right - left))
    figure = plt.figure(figsize=(width / 100, height / 100), dpi=100)
    axes = figure.add_axes((0, 0, 1, 1))
    axes.imshow(tinted, interpolation="bilinear")
    axes.contour(terrain, levels=range(3200, 6800, 200), linewidths=0.4, colors="#30383a", alpha=0.34)
    axes.set(xlim=(left - 0.5, right - 0.5), ylim=(bottom - 0.5, top - 0.5))
    axes.set_axis_off()
    figure.canvas.draw()
    image = Image.fromarray(np.asarray(figure.canvas.buffer_rgba())).convert("RGB")
    image.resize((width, height), Image.Resampling.LANCZOS).save(output, quality=87)
    plt.close(figure)


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    bounds = json.loads((root / "src/components/tourism/pilot-terrain.json").read_text())
    render(*load_terrain(bounds), bounds, root / "public/images/llanganuco-relief.webp")
