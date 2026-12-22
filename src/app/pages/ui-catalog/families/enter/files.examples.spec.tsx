import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { FileUploadExample, SeveralFilesExample } from './files.examples.tsx';

describe('files examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<FileUploadExample />
				<SeveralFilesExample />
			</>,
		);
	});

	afterEach(cleanup);

	// tests

	test('shows the file chosen for a document', async () => {
		const upload = within(
			screen.getByRole('region', { name: 'FileUpload' }),
		);

		await userEvent.upload(
			upload.getByLabelText(/^Medical certificate/u, {
				selector: 'input',
			}),
			new File(['%PDF'], 'certificate.pdf', { type: 'application/pdf' }),
		);

		expect(upload.getByText('certificate.pdf')).toBeInTheDocument();
		expect(upload.getAllByRole('alert')).toHaveLength(1);
	});

	test('refuses a heavy file and shows how far the upload of a good one is', async () => {
		const input = screen.getByLabelText<HTMLInputElement>(
			/^Medical certificate/u,
			{ selector: 'input' },
		);
		const user = userEvent.setup({ applyAccept: false });

		await user.upload(
			input,
			new File([new Uint8Array(6 * 1024 * 1024)], 'heavy.pdf', {
				type: 'application/pdf',
			}),
		);

		expect(input.files).toHaveLength(0);

		await user.upload(
			input,
			new File(['%PDF'], 'certificate.pdf', { type: 'application/pdf' }),
		);

		expect(
			screen.getByRole('progressbar', { name: 'Uploading file' }),
		).toHaveValue(40);
	});
});
