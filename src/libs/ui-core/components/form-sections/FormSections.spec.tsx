import {
	act,
	cleanup,
	render,
	screen,
	waitFor,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { mockResizeObserver } from '../../__mocks__/resize-observer.mock.ts';
import { Button } from '../button/Button.tsx';
import { Field } from '../field/Field.tsx';
import { InputRut } from '../input-rut/InputRut.tsx';
import { Input } from '../input/Input.tsx';
import { RadioGroup } from '../radio-group/RadioGroup.tsx';
import { TagsInput } from '../tags-input/TagsInput.tsx';
import { FormSection } from './FormSection.tsx';
import { FormSections, type FormSectionsProps } from './FormSections.tsx';

const Claim = ({
	hasWitness = false,
	...props
}: Partial<FormSectionsProps> & { hasWitness?: boolean }) => (
	<form
		aria-label='Report'
		noValidate
		onSubmit={(event) => event.preventDefault()}
	>
		<FormSections {...props}>
			<Field label='Folio'>
				<Input />
			</Field>
			<FormSection id='worker' title='Worker'>
				<Field label='RUT' required>
					<InputRut />
				</Field>
				<Field label='Name' required>
					<Input />
				</Field>
			</FormSection>
			{hasWitness && (
				<FormSection id='witness' title='Witness'>
					<Field label='Account'>
						<Input />
					</Field>
				</FormSection>
			)}
			<FormSection aria-label='Notes' id='notes'>
				<Field label='Note'>
					<Input />
				</Field>
			</FormSection>
			<FormSection id='nameless'>Nameless</FormSection>
		</FormSections>
		<Button type='submit'>Send</Button>
		<Button type='reset'>Clear</Button>
	</form>
);

const link = (name: RegExp | string) => screen.findByRole('link', { name });
const names = () => screen.getAllByRole('link').map((node) => node.textContent);

describe(FormSections, () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	// tests
	test('draws its sections as named regions, without an index', () => {
		render(<Claim />);

		expect(
			within(screen.getByRole('region', { name: 'Worker' })).getByRole(
				'textbox',
				{ name: /Name/u },
			),
		).toBeInTheDocument();
		expect(screen.getByRole('region', { name: 'Notes' })).toHaveAttribute(
			'id',
			'notes',
		);
		expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
	});

	test('draws them as boxes, or only the one that says so', () => {
		const { rerender } = render(<Claim variant='box' />);

		expect(screen.getByRole('group', { name: 'Worker' })).toHaveAttribute(
			'id',
			'worker',
		);
		expect(
			screen.getByRole('group', { name: 'Notes' }),
		).toBeInTheDocument();

		rerender(
			<FormSection
				description='As in the contract'
				id='alone'
				title='Company'
				variant='box'
			>
				…
			</FormSection>,
		);

		expect(
			screen.getByRole('group', { name: 'Company' }),
		).toHaveTextContent('As in the contract');
	});

	test('lists the sections that have a name, in their order as they come and go', () => {
		const { rerender } = render(<Claim navLabel='Sections' showNav />);

		expect(
			screen.getByRole('navigation', { name: 'Sections' }),
		).toBeInTheDocument();
		expect(names()).toStrictEqual(['1Worker', '2Notes']);

		rerender(<Claim hasWitness showNav />);

		expect(names()).toStrictEqual(['1Worker', '2Witness', '3Notes']);

		rerender(<Claim showNav />);

		expect(names()).toStrictEqual(['1Worker', '2Notes']);
	});

	test('has no index without a section to list', () => {
		render(
			<FormSections showNav showStatus>
				<Input aria-label='Folio' />
			</FormSections>,
		);

		expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
	});

	test('says how each section is as the form is filled in', async () => {
		render(<Claim showNav showStatus />);

		await expect(
			link(/Worker.*2 fields missing/u),
		).resolves.toBeInTheDocument();
		await expect(link(/Notes.*Optional/u)).resolves.toBeInTheDocument();
		expect(screen.getByText('0 of 1 complete')).toBeInTheDocument();

		await userEvent.type(
			screen.getByRole('textbox', { name: /Name/u }),
			'Ana',
		);

		await expect(link(/1 field missing/u)).resolves.toHaveAttribute(
			'data-state',
			'incomplete',
		);
	});

	test('a value half typed is still missing', async () => {
		render(<Claim showNav showStatus />);
		await userEvent.type(
			screen.getByRole('textbox', { name: /Name/u }),
			'Ana',
		);
		await userEvent.type(
			screen.getByRole('textbox', { name: /RUT/u }),
			'1234',
		);

		await expect(link(/1 field missing/u)).resolves.toBeInTheDocument();

		await userEvent.clear(screen.getByRole('textbox', { name: /RUT/u }));
		await userEvent.type(
			screen.getByRole('textbox', { name: /RUT/u }),
			'123456785',
		);

		await expect(link(/Worker.*Complete/u)).resolves.toBeInTheDocument();
		expect(screen.getByText('1 of 1 complete')).toBeInTheDocument();
	});

	test('what is missing is an error once sent, until a reset', async () => {
		render(<Claim navPlacement='top' showNav showStatus />);
		await userEvent.click(screen.getByRole('button', { name: 'Send' }));

		await waitFor(() =>
			expect(
				screen.getByRole('link', { name: /Worker/u }),
			).toHaveAttribute('data-state', 'error'),
		);
		// said, never drawn on a field nobody touched
		expect(
			screen.getByRole('textbox', { name: /Name/u }),
		).not.toHaveAttribute('aria-invalid', 'true');

		await userEvent.click(screen.getByRole('button', { name: 'Clear' }));

		await waitFor(() =>
			expect(
				screen.getByRole('link', { name: /Worker/u }),
			).toHaveAttribute('data-state', 'incomplete'),
		);
	});

	test('counts a group of radios once and leaves out what is disabled', async () => {
		render(
			<form>
				<FormSections showNav showStatus>
					<FormSection id='kind' title='Kind'>
						<RadioGroup
							legend='Kind'
							name='kind'
							options={[
								{ label: 'Work', value: 'work' },
								{ label: 'Commuting', value: 'way' },
							]}
							required
						/>
						<Field label='Place' required>
							<Input disabled />
						</Field>
					</FormSection>
					<FormSection id='company' title='Company'>
						<Field label='City' required>
							<TagsInput defaultValue={['Leeds']} />
						</Field>
					</FormSection>
				</FormSections>
			</form>,
		);

		await expect(
			link(/Kind.*1 field missing/u),
		).resolves.toBeInTheDocument();
		await expect(link(/Company.*Complete/u)).resolves.toBeInTheDocument();

		await userEvent.click(screen.getByRole('radio', { name: 'Work' }));

		await expect(link(/Kind.*Complete/u)).resolves.toBeInTheDocument();
	});

	test('takes the state the page gives to a section', async () => {
		render(
			<FormSections showNav showStatus>
				<FormSection id='files' missing={4} state='error' title='Files'>
					…
				</FormSection>
			</FormSections>,
		);

		await expect(link(/4 fields missing/u)).resolves.toHaveAttribute(
			'data-state',
			'error',
		);
	});

	test('tells its styles how tall the index is', () => {
		const sizes = mockResizeObserver();
		const { container } = render(<Claim navPlacement='top' showNav />);

		vi.spyOn(
			screen.getByRole('navigation'),
			'getBoundingClientRect',
		).mockReturnValue({ height: 47.5 } as DOMRect);
		act(() => sizes.resize());

		expect(container.innerHTML).toContain('--ui-form-sections-nav: 48px');
	});
});
