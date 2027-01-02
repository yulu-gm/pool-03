"""Offline only. See README for OpenCL, PyOpenCL and Pillow requirements."""
from pathlib import Path
import json
import sys
import time

import numpy as np
from PIL import Image
import pyopencl as cl

tmp = Path(sys.argv[1])
settings = json.loads((tmp / "model.json").read_text())
quality = sys.argv[2]
area_samples, bounces, reflection_samples = {
    "draft": (2, [6, 10], 1),
    "review": (7, [16, 24, 40], 3),
    "final": (24, [24, 42, 72, 144, 384], 12),
}[quality]
width, height = settings["width"], settings["transportHeight"]
devices = [d for platform in cl.get_platforms() for d in platform.get_devices()]
device = max(devices, key=lambda d: (d.type == cl.device_type.GPU, d.global_mem_size))
print("OpenCL", device.name, quality, flush=True)
ctx = cl.Context([device])
queue = cl.CommandQueue(ctx)
def daylight():
    # OpenCL constants generated directly from the renderer's roof bays.
    sun = settings["sun"]
    lines = [f"#define BEAM ((float2)({sun['x']:.7f}f,{sun['z']:.7f}f))",
             f"#define SPREAD {sun['spread']:.7f}f"]
    for roof in settings["roofs"]:
        name = roof["id"].upper()
        dims = [roof[k] for k in ("x","z","halfX","halfZ")]
        values = ",".join(f"{v:.7f}f" for v in dims)
        lines += [f"#define {name}_ROOF ((float4)({values}))",
                  f"#define {name}_EAVES {roof['eaves']:.7f}f"]
    return "\n".join(lines) + "\n"


source = daylight() + Path(__file__).with_name("transport.cl").read_text(encoding="utf-8")
program = cl.Program(ctx, source).build(options=["-cl-std=CL1.2"])
flags = cl.mem_flags
integer = np.int32


def read(name):
    return np.fromfile(tmp / (name + ".f32"), np.float32)


def upload(data):
    return cl.Buffer(ctx, flags.READ_ONLY | flags.COPY_HOST_PTR, hostbuf=data)


def target(w=width, h=height):
    return cl.Buffer(ctx, flags.READ_WRITE, w * h * 16)


def run(kernel, n, *args):
    # Avoid dispatching multi-second kernels to a Windows display adapter.
    # Bound GPU queue depth as well as the work performed by each command.
    start = time.perf_counter()
    batch = 16384
    if kernel.function_name == "gather":
        # Budget rays per submission, even on the longer last bounce.
        batch = 1536 if int(args[-1]) > 160 else 4096
    for i in range(0, n, batch):
        kernel(queue, (min(n-i, batch),), None, *args, global_offset=(i,))
        if i % (batch * 4) == 0:
            queue.finish()
    queue.finish()
    print(kernel.function_name, round(time.perf_counter()-start, 2), "s", flush=True)


def encode(texture, name, w, h):
    output = np.empty((h, w, 4), np.float32)
    cl.enqueue_copy(queue, output, texture).wait()
    if not np.isfinite(output).all():
        raise ArithmeticError(name + " contains non-finite energy")
    sample = output[::4, ::4, :3].mean(axis=2)
    print(name, w, h, "linear mean / 95%:", round(float(sample.mean()), 4),
          round(float(np.percentile(sample, 95)), 4), flush=True)
    # Alpha is irradiance rather than coverage; keep it nonzero so that
    # lossless WebP never replaces a mains texel with transparent black.
    np.log2(1 + np.maximum(output * 32, 0), out=output)
    output[:, :, :3] *= 255 / 9
    output[:, :, 3] = 32 + output[:, :, 3] * 223 / 9
    data = np.clip(np.rint(output), 0, 255).astype(np.uint8)
    if name == "projection.webp":
        # Grayscale irradiance is stored as VP8L, uploaded as R8.
        data[:, :, 1] = data[:, :, 0]
        data[:, :, 2] = data[:, :, 0]
    if name in ("environment.webp", "projection.webp"):
        data[:, :, 3] = 255
    path = tmp / name
    Image.fromarray(data).save(path, lossless=True, method=3, exact=True)
    if not np.array_equal(data, np.asarray(Image.open(path).convert("RGBA"))):
        raise ValueError("Radiance failed WebP round trip")


nodes = read("nodes")
world = [upload(nodes), integer(len(nodes)//8), upload(read("triangles"))]
patches = read("chart").reshape((-1, 16))
owner = np.full((height, width), -1, np.int32)
for j, (x, y, w, h) in enumerate(patches[:, [3, 7, 11, 15]].astype(np.int32)):
    owner[y:y+h, x:x+w] = j
chart = [upload(patches), upload(owner)]
direct, a, b = target(), target(), target()
run(program.direct, width * height, *world, *chart, upload(read("lamps")),
    integer(settings["lamps"]), integer(area_samples), direct)
gather = program.gather
smooth = program.smoothField
for num, samples in enumerate(bounces):
    run(gather, width * height, *world, *chart, direct, direct if num == 0 else a, b,
        integer(num), integer(samples))
    run(smooth, width * height, b, chart[-1], a, integer(height))

origins = np.pad(np.array(settings["origins"], np.float32), ((0, 0), (0, 1)))
env_width, env_height = 256, len(origins) * 128
env = target(env_width, env_height)
run(program.probes, env_width * env_height, *world, a, upload(origins), env,
    integer(env_width), integer(reflection_samples))
# The appended rows are private to neighbouring receivers. Do not upload
# them with the M1 volume or charge memory for inactive floors at runtime.
encode(a, settings["chartFile"], width, settings["height"])
encode(env, "environment.webp", env_width, env_height)
screen = settings.get("screen")
if screen:
    frame = np.array([*screen["centre"], screen["aperture"], screen["height"]], np.float32)
    run(program.printLight, width * height, *world, *chart, upload(frame),
        integer(area_samples * 4), direct)
    for num, samples in enumerate(bounces[-3:]):
        run(gather, width * height, *world, *chart, direct, direct if num == 0 else a, b,
            integer(-1-num), integer(samples))
        run(smooth, width * height, b, chart[-1], a, integer(height))
    encode(a, "projection.webp", width, settings["height"])
