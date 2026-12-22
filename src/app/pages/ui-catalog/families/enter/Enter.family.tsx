import {
	DomainFieldsExample,
	FieldExample,
	FieldGroupsExample,
	InputAmountExample,
	LabelExample,
	NumberInputExample,
	PasswordInputExample,
	PinInputExample,
	SelectExample,
	SizesExample,
	TagsInputExample,
} from './fields.examples.tsx';
import { FileUploadExample, SeveralFilesExample } from './files.examples.tsx';
import { SignaturePadExample } from './signature.examples.tsx';

/**
 * Fields to type in, files to attach, a signature to draw.
 *
 * @returns examples of the family
 */
export const EnterFamily = () => (
	<>
		<FieldExample />
		<LabelExample />
		<SizesExample />
		<SelectExample />
		<InputAmountExample />
		<NumberInputExample />
		<PasswordInputExample />
		<PinInputExample />
		<TagsInputExample />
		<DomainFieldsExample />
		<FieldGroupsExample />
		<FileUploadExample />
		<SeveralFilesExample />
		<SignaturePadExample />
	</>
);
