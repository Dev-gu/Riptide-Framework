# Garages and the cars in them

Code: `garage_tree.h`, `delivery.cpp` in [`riptide/src`](../riptide/src). Read only: nothing here writes to the inventory.

## Where a car is kept

The character's inventory is a tree of records. Each has an item, a slot, a GUID and children.

```
garage        slot 0xE99F1E83
  a node
    storage   slot 0x48C26615 (slotid_garage)
      car     item is one of 388 vehicle items
        part  item of a paint or a part, slot says where it sits
```

Vehicle Storage (`slotid_vehicle_storage`, `0x54952067`) holds more storages. The wardrobe (`0x350BCC77`) has hundreds of records and no cars, so skip it. Read a few records a frame: all of them at once can be felt.

## Making a copy of a car

1. Make the model, then put on the preset it started from. `0x9C2D28FB1F9C1F71` (record, out) gives the GUID, the kit at `+0x10` and the preset at `+0x14`. Without one, `0x07F708582FFBA237` (kit, 0, 0) gives the kit's standard preset.
2. Put on what the record lists, in the order the game does it, paint first.
3. Read each slot back, and try again where it didn't take.

A part has two numbers, the one in the inventory and the one the fitting natives want. `garage_items.inc` has both. "Restore" entries and keys aren't parts.

| Native | Use |
| --- | --- |
| `0xA94B764BC661FD57` | the parts on a car now |
| `0xAC7E989CA0303B7A` | the slot of a part |
| `0xF8D9720AB9633C40` | fit a part |
| `0xBAF45734DD937C4E` | take one off |
| `0x5F92584040AFFA8B` | read a slot |
| `0x6641A3E95C5A9BCF` | put a preset on |

## Not known yet

- What `0x0BD67FB8D7739376` (car, kit, preset, flag) does.
- Where the colour of a car comes from when its record lists no body paint. Copies of those come out in a colour that changes.
- 26 vehicle items have no model, and 22 parts have no known slot.
