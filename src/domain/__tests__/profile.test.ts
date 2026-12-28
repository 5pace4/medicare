import { cleanProfileName, firstName, MAX_PROFILE_NAME_LENGTH, profileInitials } from '../profile';

describe('cleanProfileName', () => {
  it('trims and collapses spaces', () => {
    expect(cleanProfileName('  Tofayel   Ahmmed \n Babu ')).toBe('Tofayel Ahmmed Babu');
  });

  it('turns a blank name into an empty one', () => {
    expect(cleanProfileName('    ')).toBe('');
  });

  it('caps the length without splitting a character', () => {
    const long = 'আ'.repeat(MAX_PROFILE_NAME_LENGTH + 20);
    expect(Array.from(cleanProfileName(long))).toHaveLength(MAX_PROFILE_NAME_LENGTH);
    expect(Array.from(cleanProfileName('😀'.repeat(60)))).toHaveLength(MAX_PROFILE_NAME_LENGTH);
  });
});

describe('profileInitials', () => {
  it('uses the first letter of the first and last word', () => {
    expect(profileInitials('tofayel babu')).toBe('TB');
    expect(profileInitials('Tofayel Ahmmed Babu')).toBe('TB');
  });

  it('uses one letter for a single word', () => {
    expect(profileInitials('Rahim')).toBe('R');
  });

  it('is empty without a name', () => {
    expect(profileInitials('')).toBe('');
    expect(profileInitials('   ')).toBe('');
  });

  it('keeps a whole Bangla letter', () => {
    expect(profileInitials('রহিম উদ্দিন')).toBe('রউ');
  });
});

describe('firstName', () => {
  it('is the first word only', () => {
    expect(firstName('Tofayel')).toBe('Tofayel');
    expect(firstName('Tofayel Ahmmed')).toBe('Tofayel');
    expect(firstName('  রহিম   উদ্দিন আহমেদ ')).toBe('রহিম');
  });

  it('is empty without a name', () => {
    expect(firstName('   ')).toBe('');
  });
});
