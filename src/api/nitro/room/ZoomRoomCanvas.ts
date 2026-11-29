import { NitroPoint } from '@nitrots/nitro-renderer';
import { GetRoomEngine } from './GetRoomEngine';

export const ROOM_ZOOM_DEFAULT = 1;
export const ROOM_ZOOM_MIN = 0.25;
export const ROOM_ZOOM_MAX = 2;

// Zoom levels this close to the default snap to it, so the room can go back to crisp, unscaled pixels.
const DEFAULT_SNAP = 0.03;

/**
 * Sets the room canvas zoom, keeping the screen point (x, y) in place. With no point given, the canvas
 * center stays in place. Points are in the same screen pixels as the mouse events (clientX/clientY): the canvas
 * fills the window. Returns the zoom actually applied.
 */
export const ZoomRoomCanvas = (roomId: number, scale: number, x: number = null, y: number = null, canvasId: number = 1): number =>
{
    const roomEngine = GetRoomEngine();
    const canvas = roomEngine.getRoomInstanceRenderingCanvas(roomId, canvasId);

    if(!canvas) return ROOM_ZOOM_DEFAULT;

    const oldScale = canvas.scale;

    let newScale = Math.min(ROOM_ZOOM_MAX, Math.max(ROOM_ZOOM_MIN, scale));

    if(Math.abs(newScale - ROOM_ZOOM_DEFAULT) < DEFAULT_SNAP) newScale = ROOM_ZOOM_DEFAULT;

    if(newScale === oldScale) return oldScale;

    if((x === null) || (y === null))
    {
        x = (window.innerWidth / 2);
        y = (window.innerHeight / 2);
    }

    // The room point under (x, y), worked out from the canvas's own offset and scale. The renderer's
    // anchoring uses the display transform, which only updates on the next frame, so several wheel events
    // in one frame would make the room drift.
    const roomX = ((x - canvas.screenOffsetX) / oldScale);
    const roomY = ((y - canvas.screenOffsetY) / oldScale);

    roomEngine.setRoomInstanceRenderingCanvasScale(roomId, canvasId, newScale);

    // Rooms that restrict scaling ignore the change.
    if(canvas.scale !== newScale) return canvas.scale;

    roomEngine.setRoomInstanceRenderingCanvasOffset(roomId, canvasId, new NitroPoint((x - (roomX * newScale)), (y - (roomY * newScale))));

    return newScale;
}
