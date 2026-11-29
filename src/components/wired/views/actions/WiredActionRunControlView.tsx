import { FC, useEffect, useState } from 'react';
import { LocalizeText, WiredFurniType } from '../../../../api';
import { Column, Text } from '../../../../common';
import { useWired, useWiredPanel } from '../../../../hooks';
import { WiredActionBaseView } from './WiredActionBaseView';

// WIRED Control Panel only: pick another control of the panel to run. Int param 0 is the control's id.
export const WiredActionRunControlView: FC<{}> = props =>
{
    const [ targetControlId, setTargetControlId ] = useState<number>(0);
    const { trigger = null, setIntParams = null } = useWired();
    const { panel = null } = useWiredPanel();

    const ownControl = (panel && trigger) ? panel.controls.find(control => control.items.some(item => (item.itemId === trigger.id))) : null;
    const otherControls = (panel ? panel.controls.filter(control => (control !== ownControl)) : []);

    const save = () => setIntParams([ targetControlId ]);

    useEffect(() =>
    {
        setTargetControlId((trigger && trigger.intData.length) ? trigger.intData[0] : 0);
    }, [ trigger ]);

    return (
        <WiredActionBaseView requiresFurni={ WiredFurniType.STUFF_SELECTION_OPTION_NONE } hasSpecialInput={ true } save={ save }>
            <Column gap={ 1 }>
                <Text small>{ LocalizeText('wiredpanel.runcontrol.info') }</Text>
                <Text bold>{ LocalizeText('wiredpanel.runcontrol.target') }</Text>
                { !otherControls.length && <Text small variant="muted">{ LocalizeText('wiredpanel.runcontrol.empty') }</Text> }
                { !!otherControls.length &&
                    <select className="form-select form-select-sm" value={ targetControlId } onChange={ event => setTargetControlId(parseInt(event.target.value)) }>
                        <option value={ 0 } disabled>{ LocalizeText('wiredpanel.runcontrol.choose') }</option>
                        { otherControls.map(control => <option key={ control.id } value={ control.id }>{ control.enabled ? control.name : `${ control.name } (${ LocalizeText('wiredpanel.off') })` }</option>) }
                    </select> }
            </Column>
        </WiredActionBaseView>
    );
}
