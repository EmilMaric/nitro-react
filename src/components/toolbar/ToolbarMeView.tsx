import { MouseEventType, RoomObjectCategory } from '@nitrots/nitro-renderer';
import { Dispatch, FC, PropsWithChildren, SetStateAction, useEffect, useRef } from 'react';
import { CreateLinkEvent, DispatchUiEvent, GetConfiguration, GetRoomEngine, GetRoomSession, GetSessionDataManager, GetUserProfile, LocalizeText } from '../../api';
import { Base, Column, Flex, LayoutItemCountView } from '../../common';
import { GuideToolEvent } from '../../events';

interface ToolbarMeViewProps
{
    useGuideTool: boolean;
    unseenAchievementCount: number;
    setMeExpanded: Dispatch<SetStateAction<boolean>>;
}

const MeMenuItem: FC<PropsWithChildren<{ icon: string; label: string; onClick: () => void }>> = props =>
{
    const { icon, label, onClick, children = null } = props;

    return (
        <Column pointer alignItems="center" gap={ 1 } className="me-menu-item" onClick={ onClick }>
            <Flex center className="me-menu-item-icon">
                <Base position="relative" className={ `navigation-item icon ${ icon }` }>
                    { children }
                </Base>
            </Flex>
            <span className="me-menu-item-label">{ label }</span>
        </Column>
    );
}

export const ToolbarMeView: FC<PropsWithChildren<ToolbarMeViewProps>> = props =>
{
    const { useGuideTool = false, unseenAchievementCount = 0, setMeExpanded = null, children = null, ...rest } = props;
    const elementRef = useRef<HTMLDivElement>();

    useEffect(() =>
    {
        const roomSession = GetRoomSession();

        if(!roomSession) return;

        GetRoomEngine().selectRoomObject(roomSession.roomId, roomSession.ownRoomIndex, RoomObjectCategory.UNIT);
    }, []);

    useEffect(() =>
    {
        const onClick = (event: MouseEvent) => setMeExpanded(false);

        // Defer registration so the click that opened the menu doesn't immediately close it
        const timeout = setTimeout(() => document.addEventListener(MouseEventType.MOUSE_CLICK, onClick), 0);

        return () =>
        {
            clearTimeout(timeout);
            document.removeEventListener(MouseEventType.MOUSE_CLICK, onClick);
        };
    }, [ setMeExpanded ]);

    return (
        <Flex innerRef={ elementRef } alignItems="end" className="nitro-toolbar-me" gap={ 1 }>
            { (GetConfiguration('guides.enabled') && useGuideTool) &&
                <MeMenuItem icon="icon-me-helper-tool" label={ LocalizeText('widget.memenu.guide') } onClick={ () => DispatchUiEvent(new GuideToolEvent(GuideToolEvent.TOGGLE_GUIDE_TOOL)) } /> }
            <MeMenuItem icon="icon-me-achievements" label={ LocalizeText('widget.memenu.achievements') } onClick={ () => CreateLinkEvent('achievements/toggle') }>
                { (unseenAchievementCount > 0) &&
                    <LayoutItemCountView count={ unseenAchievementCount } /> }
            </MeMenuItem>
            <MeMenuItem icon="icon-me-profile" label={ LocalizeText('widget.memenu.profile') } onClick={ () => GetUserProfile(GetSessionDataManager().userId) } />
            <MeMenuItem icon="icon-me-rooms" label={ LocalizeText('widget.memenu.myrooms') } onClick={ () => CreateLinkEvent('navigator/search/myworld_view') } />
            <MeMenuItem icon="icon-me-clothing" label={ LocalizeText('widget.memenu.editavatar') } onClick={ () => CreateLinkEvent('avatar-editor/toggle') } />
            <MeMenuItem icon="icon-me-settings" label={ LocalizeText('widget.memenu.settings') } onClick={ () => CreateLinkEvent('user-settings/toggle') } />
            { children }
        </Flex>
    );
}
