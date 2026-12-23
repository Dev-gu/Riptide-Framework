// A first mod: F9 throws you up in the air. Everything a mod needs is here: a script that runs with the game, a key,
// a few natives and a message on the screen. Build it with build.bat (Windows) or make (Linux, MinGW).
#include <windows.h>
#include <atomic>

#include "main.h"     // ViceHook: scripts, keys, messages
#include "natives.h"  // the game's functions, by name

namespace {
std::atomic<bool> g_pressed{false};

// Keys arrive here. Only take note of them: natives may only be called from the script below.
void onKey(DWORD key, WORD, BYTE, BOOL, BOOL, BOOL wasDown, BOOL isUp) {
    if (key == VK_F9 && !wasDown && !isUp) g_pressed = true;
}

void jump() {
    const Entity me = PLAYER::PLAYER_PED_ID();
    if (!ENTITY::DOES_ENTITY_EXIST(me)) return;                          // loading, or no character yet
    if (PED::IS_PED_IN_ANY_VEHICLE(me, FALSE, FALSE, FALSE)) { showNotification("Get out of the car first"); return; }
    Vector3 up;
    up.z = 12.f;                                                         // metres a second; z is up in the game
    ENTITY::SET_ENTITY_VELOCITY(me, up);
}

// The script: goes on for as long as the game runs, and gives the frame back with WAIT every time round.
void script() {
    showNotification("Starter mod is on: press F9");
    for (;;) {
        if (g_pressed.exchange(false)) jump();
        WAIT(0);
    }
}
}  // namespace

BOOL APIENTRY DllMain(HMODULE module, DWORD reason, LPVOID) {
    if (reason == DLL_PROCESS_ATTACH) {
        DisableThreadLibraryCalls(module);
        scriptRegister(module, script);
        keyboardHandlerRegister(onKey);
    } else if (reason == DLL_PROCESS_DETACH) {
        keyboardHandlerUnregister(onKey);
        scriptUnregister(module);
    }
    return TRUE;
}
