import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Sparkline, type SparklineProps } from './Sparkline.tsx';

inChile();

const LABEL = 'Licencias, últimos 6 meses';
const VALUES = [1200, 1350, null, 980, 1410, 1500];
const SUMMARY = `${LABEL}: de 1.200 a 1.500; mínimo 980, máximo 1.500`;

const renderSparkline = (props: Partial<SparklineProps> = {}) =>
	render(<Sparkline label={LABEL} values={VALUES} {...props} />);

const image = () => screen.getByRole('img');

describe(Sparkline, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is an image that says its ends and extremes after its label', () => {
		renderSparkline();

		expect(image()).toHaveAccessibleName(SUMMARY);
		expect(image()).not.toHaveAttribute('tabindex');
	});

	test.each([
		['sm', '64', '16'],
		['md', '96', '24'],
		['lg', '128', '32'],
	] as const)('draws at the %s size', (size, width, height) => {
		renderSparkline({ size });

		expect(image()).toHaveAttribute('data-size', size);
		expect(image()).toHaveAttribute('width', width);
		expect(image()).toHaveAttribute('height', height);
		expect(image()).toHaveAttribute('viewBox', `0 0 ${width} ${height}`);
	});

	test('takes the colour of its text unless it is given a tone', () => {
		renderSparkline();

		expect(image()).toHaveAttribute('data-size', 'md');
		expect(image()).not.toHaveAttribute('data-tone');

		cleanup();
		renderSparkline({ tone: 'danger' });

		expect(image()).toHaveAttribute('data-tone', 'danger');
	});

	test('marks its last point when asked', () => {
		renderSparkline();

		expect(screen.queryByLabelText('1.500')).not.toBeInTheDocument();

		cleanup();
		renderSparkline({ dot: true });

		expect(screen.getByLabelText('1.500')).toBeInTheDocument();
	});

	test('writes its figures with the format and the texts given', () => {
		renderSparkline({
			values: [36.5, 38.2, 37],
			labels: {
				summary: ({ first, last }) => `sube de ${first} a ${last}`,
			},
			formatValue: (value) => `${value} °C`,
		});

		expect(image()).toHaveAccessibleName(
			`${LABEL}: sube de 36.5 °C a 37 °C`,
		);
	});

	test('says so when it has no value, and marks no point', () => {
		renderSparkline({ dot: true, values: [null] });

		expect(image()).toHaveAccessibleName(`${LABEL}: Sin datos`);
		expect(screen.queryByLabelText('0')).not.toBeInTheDocument();
	});

	test('keeps the class and the native props given', () => {
		render(
			<Sparkline
				className='extra'
				data-testid='trend'
				label={LABEL}
				values={VALUES}
			/>,
		);

		expect(screen.getByTestId('trend')).toHaveClass('extra');
	});
});
