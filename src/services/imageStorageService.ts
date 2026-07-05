import { Directory, File, Paths } from 'expo-file-system';
import { createUuid } from '@/utils/uuid';

const REPORTS_DIR = 'reports';

function ensureReportsDirectory(): Directory {
  const directory = new Directory(Paths.document, REPORTS_DIR);
  if (!directory.exists) {
    directory.create({ intermediates: true });
  }
  return directory;
}

export async function saveReportImage(tempUri: string): Promise<string> {
  const directory = ensureReportsDirectory();
  const fileName = `${createUuid()}.jpg`;
  const source = new File(tempUri);
  const destination = new File(directory, fileName);
  source.copy(destination);
  return destination.uri;
}
