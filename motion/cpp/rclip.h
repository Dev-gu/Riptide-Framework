// rclip.h: plays a move made in Riptide Motion, in your own mod. C++17, no other files needed.
//
//   #include "wave.h"                      // from the app: Export > C++
//   rclip::Pose p = rclip::sample(clip_wave, seconds);
//   if (p.done) ...                        // a move that doesn't loop has ended
//
// The numbers in a clip are in the app's axes: y up, facing +z, his left +x, metres. A bone's turn is its turn in
// the world from the T-pose, not from its parent. rclip::toGame gives the same in GTA VI's axes (z up, facing +y,
// his right +x). Writing the pose into a ped is the mod's own work: see docs/motion-in-game.md in this repository.
#pragma once
#include <cmath>
#include <cstddef>

namespace rclip {

constexpr int kBones = 22;
// The bones of a row, in order.
constexpr const char* BONES[kBones] = {
    "Pelvis", "Spine0", "Spine1", "Spine2", "Neck0", "Head",
    "L_Clavicle", "L_UpperArm", "L_Forearm", "L_Hand", "L_Thigh", "L_Calf",
    "L_Foot", "L_Toe0", "R_Clavicle", "R_UpperArm", "R_Forearm", "R_Hand",
    "R_Thigh", "R_Calf", "R_Foot", "R_Toe0",
};

struct Vec { float x, y, z; };
struct Quat { float x, y, z, w; };

struct Clip {
    const float* rows;  // count rows of 3 + kBones * 4 numbers
    int count;
    float fps;
    bool loop;          // the last row is followed by the first
};

struct Pose {
    Vec hips;           // where the hips are, from the spot he stands on
    Quat bone[kBones];
    bool done;          // past the end of a move that doesn't loop
};

// How long a move takes, in seconds. A looping one also needs the step from its last row to its first.
inline float length(const Clip& c) { return c.count < 1 || c.fps <= 0 ? 0.f : float(c.loop ? c.count : c.count - 1) / c.fps; }

// The way between two turns, a at 0 and b at 1, always the short way round.
inline Quat mix(const Quat& a, const Quat& b, float k) {
    const float s = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -k : k, r = 1 - k;
    Quat q{a.x * r + b.x * s, a.y * r + b.y * s, a.z * r + b.z * s, a.w * r + b.w * s};
    const float l = std::sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w);
    if (!(l > 1e-6f)) return a;
    return {q.x / l, q.y / l, q.z / l, q.w / l};
}

// The pose at a time in seconds.
inline Pose sample(const Clip& c, float seconds) {
    Pose p{};
    for (Quat& q : p.bone) q.w = 1;
    if (!c.rows || c.count < 1) { p.done = true; return p; }
    float at = std::isfinite(seconds) && seconds > 0 ? seconds * c.fps : 0.f;
    if (c.loop) at = std::fmod(at, float(c.count));
    else if (at >= float(c.count - 1)) { at = float(c.count - 1); p.done = true; }
    int i = int(at);
    if (i >= c.count) i = c.count - 1;
    const int j = i + 1 < c.count ? i + 1 : c.loop ? 0 : i;
    const float k = at - float(i);
    constexpr size_t kRow = 3 + kBones * 4;
    const float *a = c.rows + size_t(i) * kRow, *b = c.rows + size_t(j) * kRow;
    p.hips = {a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k};
    for (int n = 0; n < kBones; n++) {
        const float *qa = a + 3 + n * 4, *qb = b + 3 + n * 4;
        p.bone[n] = mix({qa[0], qa[1], qa[2], qa[3]}, {qb[0], qb[1], qb[2], qb[3]}, k);
    }
    return p;
}

// Two poses mixed, for going from one move to another without a jump: k 0 is a, 1 is b.
inline Pose blend(const Pose& a, const Pose& b, float k) {
    k = k < 0 ? 0 : k > 1 ? 1 : k;
    Pose p{};
    p.hips = {a.hips.x + (b.hips.x - a.hips.x) * k, a.hips.y + (b.hips.y - a.hips.y) * k, a.hips.z + (b.hips.z - a.hips.z) * k};
    for (int n = 0; n < kBones; n++) p.bone[n] = mix(a.bone[n], b.bone[n], k);
    p.done = b.done;
    return p;
}

// From the app's axes to the game's.
inline Vec toGame(const Vec& v) { return {-v.x, v.z, v.y}; }
inline Quat toGame(const Quat& q) { return {-q.x, q.z, q.y, q.w}; }

}  // namespace rclip
