// Native offline builder. Run from the repository root with Node and
// Xcode command line tools. No Metal code is included in the game.
#import <Foundation/Foundation.h>
#import <Metal/Metal.h>
#include <cmath>
#include <fstream>
#include <vector>
#include <algorithm>
#include <chrono>
using namespace std;
using Clock = chrono::steady_clock;
using Buffer = id<MTLBuffer>;
using Image = id<MTLTexture>;
using Pipeline = id<MTLComputePipelineState>;
static id<MTLDevice> gpu;
static id<MTLCommandQueue> commands;
static id<MTLLibrary> lib;
struct FileTri {
  float points[9], material[9];
};
struct Island {
  float p[4], u[4], v[4], n[4];
};
struct Job {
  unsigned pass, offset, samples, sources;
};
int width, height;
static void require(bool pass, const char *what) {
  if (!pass) {
    fprintf(stderr, "Error: %s\n", what);
    exit(1);
  }
}
static Pipeline kernel(NSString *name) {
  NSError *err = nil;
  auto fn = [lib newFunctionWithName:name];
  auto result = [gpu newComputePipelineStateWithFunction:fn error:&err];
  require(result != nil, err.localizedDescription.UTF8String);
  return result;
}
static Buffer allocData(size_t count) {
  auto mem = [gpu newBufferWithLength:count options:MTLResourceStorageModeShared];
  require(mem != nil, "Unable to allocate host buffer");
  return mem;
}
static Buffer readData(string path) {
  ifstream src("bake/tmp/" + path + ".f32", ios::binary | ios::ate);
  require(src.good(), path.c_str());
  auto bytes = src.tellg();
  src.seekg(0);
  auto mem = allocData(bytes);
  src.read((char *)mem.contents, bytes);
  require(src.good(), path.c_str());
  return mem;
}
static Image image() {
  auto spec = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:MTLPixelFormatRGBA16Float
                                                                 width:width
                                                                height:height
                                                             mipmapped:NO];
  spec.usage = MTLTextureUsageShaderRead | MTLTextureUsageShaderWrite;
  spec.storageMode = MTLStorageModeShared;
  auto tex = [gpu newTextureWithDescriptor:spec];
  require(tex != nil, "Unable to allocate atlas");
  return tex;
}
static void waitFor(id<MTLCommandBuffer> cmd) {
  [cmd commit];
  [cmd waitUntilCompleted];
  require(cmd.status == MTLCommandBufferStatusCompleted, cmd.error.localizedDescription.UTF8String);
}
static void run(id<MTLComputeCommandEncoder> encoder, Pipeline pipe, int rows) {
  [encoder setComputePipelineState:pipe];
  [encoder dispatchThreads:MTLSizeMake(width, rows, 1) threadsPerThreadgroup:MTLSizeMake(16, 4, 1)];
  [encoder endEncoding];
}
static void save(Image tex, int layer) {
  vector<__fp16> data(size_t(width) * height * 4u);
  [tex getBytes:data.data()
      bytesPerRow:width * 8
       fromRegion:MTLRegionMake2D(0, 0, width, height)
      mipmapLevel:0];
  // Paired back and front vertices share a small, spectrally filtered
  // part of the opposing radiance through the leaf blade.
  ifstream leaves("bake/tmp/palms.txt");
  for (int a, n; leaves >> a >> n;) {
    require(a >= 0 && n >= 0 && a + 2 * n <= width * height, "Invalid foliage pair");
    for (int i = a; i < a + n; i++)
      for (int c = 0; c < 3; c++) {
        float v = data[4 * i + c], w = data[4 * (i + n) + c], k = c == 1 ? .38f : c == 0 ? .25f : .137f;
        data[4 * i + c] = v + k * w;
        data[4 * (i + n) + c] = w + k * v;
      }
  }
  vector<unsigned char> out(size_t(width) * height * 3u);
  for (int i = 0; i < width * height; i++) {
    for (int c = 0; c < 3; c++) {
      float v = data[4 * i + c];
      require(isfinite(v), "Non-finite result");
      float l = log2f(1.f + 32.f * max(0.f, v));
      out[3 * i + c] = (unsigned char)min(255.f, floorf(.5f + l * 255.f / 9.f));
    }
  }
  ofstream dst("bake/tmp/irradiance.rgb", ios::binary);
  dst.write((char *)out.data(), out.size());
  require(dst.good(), "Unable to save atlas");
}
int main(int argc, char **argv) {
  @autoreleasepool {
    setvbuf(stdout, NULL, _IONBF, 0);
    unsigned samples = argc > 1 ? atoi(argv[1]) : 32;
    unsigned passes = argc > 2 ? atoi(argv[2]) : 4;
    ifstream("bake/tmp/extent.txt") >> width >> height;
    require(width > 0 && height > 0 && samples > 0, "Missing geometry or bad sample count");
    auto start = Clock::now();
    gpu = MTLCreateSystemDefaultDevice();
    require(gpu != nil && gpu.supportsRaytracing, "Offline bake requires ray tracing on Metal");
    auto opts = [MTLCompileOptions new];
    NSError *error = nil;
    NSString *source = [NSString stringWithContentsOfFile:@"bake/hotel.metal"
                                                 encoding:NSUTF8StringEncoding
                                                    error:&error];
    require(source != nil, error.localizedDescription.UTF8String);
    NSString *roof = [NSString stringWithContentsOfFile:@"bake/tmp/roof.h"
                                               encoding:NSUTF8StringEncoding
                                                  error:&error];
    require(roof != nil, error.localizedDescription.UTF8String);
    source = [source stringByReplacingOccurrencesOfString:@"// COURT_SUN" withString:roof];
    lib = [gpu newLibraryWithSource:source options:opts error:&error];
    require(lib != nil, error.localizedDescription.UTF8String);
    commands = [gpu newCommandQueue];
    auto transport = kernel(@"transport"), reconstruct = kernel(@"reconstruct"),
         add = kernel(@"accumulate");
    auto faces = readData("triangles");
    size_t count = faces.length / sizeof(FileTri);
    auto tris = (FileTri *)faces.contents;
    auto verts = allocData(count * 36), paint = allocData(count * 36);
    for (size_t i = 0; i < count; i++) {
      memcpy((float *)verts.contents + 9 * i, tris[i].points, 36);
      memcpy((float *)paint.contents + 9 * i, tris[i].material, 36);
    }
    faces = nil;
    auto indices = allocData(width * height * 4u);
    auto owner = (unsigned *)indices.contents;
    auto islands = readData("islands");
    auto a = (Island *)islands.contents;
    for (size_t i = 0; i < islands.length / sizeof(Island); i++) {
      int x0 = a[i].p[3], y0 = a[i].u[3], w = a[i].v[3], h = a[i].n[3];
      require(x0 >= 0 && y0 >= 0 && w > 0 && h > 0 && x0 + w <= width && y0 + h <= height,
              "Island outside atlas");
      for (int y = y0; y < y0 + h; y++)
        for (int x = x0; x < x0 + w; x++) {
          require(!owner[width * y + x], "Chart overlap");
          owner[width * y + x] = i + 1;
        }
    }
    auto lamps = readData("sources");
    auto geo = [MTLAccelerationStructureTriangleGeometryDescriptor descriptor];
    geo.triangleCount = count;
    geo.vertexBuffer = verts;
    geo.vertexStride = 12;
    geo.opaque = YES;
    auto spec = [MTLPrimitiveAccelerationStructureDescriptor descriptor];
    spec.geometryDescriptors = @[ geo ];
    MTLAccelerationStructureSizes sizes = [gpu accelerationStructureSizesWithDescriptor:spec];
    auto temp = [gpu newBufferWithLength:sizes.buildScratchBufferSize
                                 options:MTLResourceStorageModePrivate];
    auto world = [gpu newAccelerationStructureWithSize:sizes.accelerationStructureSize];
    auto build = [commands commandBuffer];
    auto encoder = [build accelerationStructureCommandEncoder];
    [encoder buildAccelerationStructure:world descriptor:spec scratchBuffer:temp scratchBufferOffset:0];
    [encoder endEncoding];
    waitFor(build);
    temp = nil;
    Image previous = image(), next = image(), tmp = image(), sum = image();
    vector<unsigned char> blank(size_t(width) * height * 8u, 0);
    [sum replaceRegion:MTLRegionMake2D(0, 0, width, height)
           mipmapLevel:0
             withBytes:blank.data()
           bytesPerRow:width * 8u];
    printf("%s, %d x %d, %zu triangles, %u samples + %u diffuse bounces\n", gpu.name.UTF8String, width,
           height, count, samples, passes);
    for (unsigned step = 0; step <= passes; step++) {
      @autoreleasepool {
        unsigned spp = step == 0   ? samples
                       : step == 1 ? samples * 2
                                   : max(4u, samples / (step >= 3 ? 3 : 2));
        int block = max(4, min(192, 8192 / int(spp)));
        for (int y = 0; y < height; y += block) {
          @autoreleasepool {
            auto cmd = [commands commandBuffer];
            auto e = [cmd computeCommandEncoder];
            Job job{step, unsigned(y), spp, unsigned(lamps.length / 32)};
            [e setAccelerationStructure:world atBufferIndex:0];
            [e setBuffer:islands offset:0 atIndex:1];
            [e setBuffer:indices offset:0 atIndex:2];
            [e setBuffer:paint offset:0 atIndex:3];
            [e setBuffer:lamps offset:0 atIndex:4];
            [e setBytes:&job length:sizeof(job) atIndex:5];
            [e setTexture:previous atIndex:0];
            [e setTexture:next atIndex:1];
            run(e, transport, min(block, height - y));
            waitFor(cmd);
          }
        }
        auto cmd = [commands commandBuffer];
        for (unsigned axis = 0; axis < 2; axis++) {
          auto e = [cmd computeCommandEncoder];
          unsigned args[] = {step, axis};
          [e setBuffer:indices offset:0 atIndex:0];
          [e setBytes:args length:sizeof(args) atIndex:1];
          [e setTexture:axis == 0 ? next : tmp atIndex:0];
          [e setTexture:axis == 0 ? tmp : next atIndex:1];
          run(e, reconstruct, height);
        }
        auto e = [cmd computeCommandEncoder];
        [e setTexture:next atIndex:0];
        [e setTexture:sum atIndex:1];
        run(e, add, height);
        waitFor(cmd);
        auto spare = previous;
        previous = next;
        next = spare;
        printf("Layer %u (%u spp) complete, %.2f s\n", step, spp,
               chrono::duration<double>(Clock::now() - start).count());
        if (step == passes)
          save(sum, step);
      }
    }
    return 0;
  }
}
