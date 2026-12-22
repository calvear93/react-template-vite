import { FileUpload } from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

export const FileUploadExample = () => {
	const [progress, setProgress] = useState<number>();

	return (
		<Example
			layout='stack'
			note='A file that was asked for: it says which document and what it must be before the attempt. Dropping the file on it is a shortcut; the button does it all. maxSize refuses a heavy file; the app uploads the file and tells how far it is with progress.'
			title='FileUpload'
		>
			<FileUpload
				accept='.pdf,image/*'
				label='Medical certificate'
				maxSize={5 * 1024 * 1024}
				name='license'
				onValueChange={(file) => setProgress(file ? 40 : undefined)}
				progress={progress}
				required
				requirements='A PDF or an image, up to 5 MB'
			/>
			<FileUpload
				accept='.csv'
				label='List of branches'
				name='branches'
				requirements='Optional. A CSV with one branch per row'
			/>
			<FileUpload
				error='The file is larger than 5 MB. Upload a smaller one.'
				label='Proof of payment'
				name='certificate'
				requirements='A PDF, up to 5 MB'
			/>
		</Example>
	);
};

export const SeveralFilesExample = () => (
	<Example
		note='Several files: each one chosen or dropped joins the list with its size and can be taken away; those not accepted say why, and the rest are taken.'
		title='FileUpload: several files'
	>
		<FileUpload
			accept='.pdf,image/*'
			label='Exams'
			maxFiles={5}
			maxSize={5 * 1024 * 1024}
			multiple
			name='exams'
			requirements='PDFs or images, up to 5 files of 5 MB'
		/>
	</Example>
);
