/**
 * How a new host wants to run the room: "tv" is two devices (this one is the remote, a TV or another device is the
 * display); "device" is one device doing both (2 in 1). It is asked every time, never remembered or pre-selected.
 */
export type Setup = 'tv' | 'device'
