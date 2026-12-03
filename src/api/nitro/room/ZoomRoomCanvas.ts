import { IRoomRenderingCanvas, NitroPoint } from '@nitrots/nitro-renderer';
import { GetRoomEngine } from './GetRoomEngine';

export const ROOM_ZOOM_DEFAULT = 1;
export const ROOM_ZOOM_MIN = 0.25;
export const ROOM_ZOOM_MAX = 2;

// Zoom levels this close to the default snap to it, so the room can go back to crisp, unscaled pixels.
const DEFAULT_SNAP = 0.03;

// The canvas offset is stored in whole pixels (the renderer drops the decimals). Working out the next zoom from that
// rounded offset adds up to 1 px of error per event, always in the same direction, so the room slides while zooming.
// So the exact offset of the last zoom is kept, and used as long as the canvas still has the offset it was given
// (it wasn't dragged, and it's the same room).
let lastZoom: { canvas: IRoomRenderingCanvas, storedX: number, storedY: number, exactX: number, exactY: number } = null;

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

    const isSameZoom = !!lastZoom && (lastZoom.canvas === canvas) && (lastZoom.storedX === canvas.screenOffsetX) && (lastZoom.storedY === canvas.screenOffsetY);
    const offsetX = (isSameZoom ? lastZoom.exactX : canvas.screenOffsetX);
    const offsetY = (isSameZoom ? lastZoom.exactY : canvas.screenOffsetY);

    // The room point under (x, y), worked out from the canvas's own offset and scale. The renderer's
    // anchoring uses the display transform, which only updates on the next frame, so several wheel events
    // in one frame would make the room drift.
    const roomX = ((x - offsetX) / oldScale);
    const roomY = ((y - offsetY) / oldScale);

    roomEngine.setRoomInstanceRenderingCanvasScale(roomId, canvasId, newScale);

    // Rooms that restrict scaling ignore the change.
    if(canvas.scale !== newScale) return canvas.scale;

    const exactX = (x - (roomX * newScale));
    const exactY = (y - (roomY * newScale));

    roomEngine.setRoomInstanceRenderingCanvasOffset(roomId, canvasId, new NitroPoint(exactX, exactY));

    lastZoom = { canvas, storedX: canvas.screenOffsetX, storedY: canvas.screenOffsetY, exactX, exactY };

    return newScale;
}
