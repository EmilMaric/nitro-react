import { FC, useEffect, useRef } from 'react';
import { DispatchMouseEvent, DispatchTouchEvent, GetNitroInstance, GetRoomEngine, GetRoomSession, ZoomRoomCanvas } from '../../api';
import { Base } from '../../common';
import { useRoom } from '../../hooks';
import { RoomSpectatorView } from './spectator/RoomSpectatorView';
import { RoomWidgetsView } from './widgets/RoomWidgetsView';

// How fast the wheel zooms: a mouse wheel notch (about 100 pixels) zooms by about 18%. Trackpad pinches send
// ctrl + wheel with much smaller deltas, so they get a bigger factor.
const WHEEL_ZOOM_SPEED = 0.002;
const PINCH_ZOOM_SPEED = 0.01;

const ZoomRoomWithWheel = (event: WheelEvent) =>
{
    const roomSession = GetRoomSession();

    if(!roomSession) return;

    // Stop the page from scrolling, and a trackpad pinch from zooming the whole browser page.
    event.preventDefault();

    let delta = event.deltaY;

    if(event.deltaMode === WheelEvent.DOM_DELTA_LINE) delta *= 16;
    else if(event.deltaMode === WheelEvent.DOM_DELTA_PAGE) delta *= window.innerHeight;

    if(!delta) return;

    const speed = (event.ctrlKey ? PINCH_ZOOM_SPEED : WHEEL_ZOOM_SPEED);
    const scale = GetRoomEngine().getRoomInstanceRenderingCanvasScale(roomSession.roomId, 1);

    ZoomRoomCanvas(roomSession.roomId, (scale * Math.exp(-delta * speed)), event.clientX, event.clientY);
}

export const RoomView: FC<{}> = props =>
{
    const { roomSession = null } = useRoom();
    const elementRef = useRef<HTMLDivElement>();

    useEffect(() =>
    {
        const canvas = GetNitroInstance().application.renderer.view;

        if(!canvas) return;

        canvas.onclick = event => DispatchMouseEvent(event);
        canvas.onmousemove = event => DispatchMouseEvent(event);
        canvas.onmousedown = event => DispatchMouseEvent(event);
        canvas.onmouseup = event => DispatchMouseEvent(event);

        canvas.ontouchstart = event => DispatchTouchEvent(event);
        canvas.ontouchmove = event => DispatchTouchEvent(event);
        canvas.ontouchend = event => DispatchTouchEvent(event);
        canvas.ontouchcancel = event => DispatchTouchEvent(event);

        canvas.onwheel = event => ZoomRoomWithWheel(event);

        const element = elementRef.current;

        if(!element) return;

        element.appendChild(canvas);
    }, []);

    return (
        <Base fit innerRef={ elementRef } className={ (!roomSession && 'd-none') }>
            { roomSession &&
                <>
                    <RoomWidgetsView />
                    { roomSession.isSpectator && <RoomSpectatorView /> }
                </> }
        </Base>
    );
}
