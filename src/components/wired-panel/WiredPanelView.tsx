import { FC } from 'react';
import { LocalizeText } from '../../api';
import { AutoGrid, Button, Column, LayoutGridItem, NitroCardContentView, NitroCardHeaderView, NitroCardView, Text } from '../../common';
import { useWiredPanel } from '../../hooks';

// A list in the same style as the shop's page list: dark text on blue-grey rows.
const WiredPanelList: FC<{ rows: { key: number, name: string, extra?: string, title?: string }[], maxHeight?: number }> = props =>
{
    const { rows = [], maxHeight = 140 } = props;

    return (
        <Column className="nitro-catalog-navigation-grid-container wired-panel-list rounded p-1" overflow="auto" style={ { maxHeight } }>
            <AutoGrid gap={ 1 } columnCount={ 1 }>
                { rows.map(row =>
                    <LayoutGridItem key={ row.key } gap={ 1 } column={ false } title={ row.title }>
                        <Text grow truncate>{ row.name }</Text>
                        { row.extra && <Text small variant="muted">{ row.extra }</Text> }
                    </LayoutGridItem>) }
            </AutoGrid>
        </Column>
    );
}

export const WiredPanelView: FC<{}> = props =>
{
    const { isVisible = false, panel = null, close = null } = useWiredPanel();

    if(!isVisible || !panel) return null;

    return (
        <NitroCardView uniqueKey="nitro-wired-panel" className="nitro-wired-panel" theme="primary-slim">
            <NitroCardHeaderView headerText={ LocalizeText('wiredpanel.title') } onCloseClick={ close } />
            <NitroCardContentView>
                { !panel.controls.length &&
                    <Column gap={ 1 }>
                        <Text bold>{ LocalizeText('wiredpanel.welcome.title') }</Text>
                        <Text small>{ LocalizeText('wiredpanel.welcome.text') }</Text>
                    </Column> }
                { !!panel.controls.length &&
                    <Column grow className="wired-panel-controls">
                        <WiredPanelList maxHeight={ 160 } rows={ panel.controls.map(control => ({ key: control.id, name: control.name, extra: control.items.length.toString(), title: control.name })) } />
                    </Column> }
                <Button fullWidth variant="secondary" onClick={ close }>{ LocalizeText('cancel') }</Button>
            </NitroCardContentView>
        </NitroCardView>
    );
}
