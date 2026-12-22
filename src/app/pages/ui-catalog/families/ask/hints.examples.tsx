import { Button, Field, Input, Popover, Tooltip } from '#libs/ui-core';
import { Example } from '../../components/example/Example.tsx';

export const PopoverExample = () => (
	<Example
		note='A panel with free content that hangs from a button: some filters, the detail of a figure. It is not modal: Escape, a click outside or leaving with Tab close it.'
		title='Popover'
	>
		<Popover icon='filter' label='Filters'>
			<Field label='Reference'>
				<Input name='folio' placeholder='INC-2026-…' />
			</Field>
			<Button size='sm'>Apply</Button>
		</Popover>
		<Popover align='end' label='How is it calculated?' variant='ghost'>
			The average of the monthly income of the last six months with
			contributions.
		</Popover>
	</Example>
);

export const TooltipExample = () => (
	<Example
		note='A hint on hover or on focus. It describes the control; it is never the only place of something needed.'
		title='Tooltip'
	>
		<Tooltip content='It downloads as a PDF'>
			<Button icon='download' iconOnly variant='outlined'>
				Download certificate
			</Button>
		</Tooltip>
		<Tooltip content='Below' side='bottom'>
			<Button variant='ghost'>Bottom</Button>
		</Tooltip>
		<Tooltip content='To the right of the control' side='right'>
			<Button variant='ghost'>Right</Button>
		</Tooltip>
		<Tooltip content='To the left' side='left'>
			<Button variant='ghost'>Left</Button>
		</Tooltip>
		<Tooltip arrow={false} content='Only the bubble'>
			<Button variant='ghost'>Without arrow</Button>
		</Tooltip>
	</Example>
);
