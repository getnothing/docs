// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { serializeIndex } from '../search/documents.ts';
import { SearchDialog } from './SearchDialog.tsx';

const INDEX = serializeIndex([
  {
    id: '/dialog/',
    route: '/dialog/',
    pageTitle: 'Dialog',
    heading: null,
    anchor: null,
    text: 'A window over the page.',
  },
  {
    id: '/dialog/#focus',
    route: '/dialog/',
    pageTitle: 'Dialog',
    heading: 'Focus',
    anchor: 'focus',
    text: 'Focus is trapped in the window.',
  },
  {
    id: '/popover/',
    route: '/popover/',
    pageTitle: 'Popover',
    heading: null,
    anchor: null,
    text: 'A floating window anchored to a trigger.',
  },
]);

let fetchMock: ReturnType<typeof vi.fn>;
let followed: string[];
const follow = (event: MouseEvent) => {
  const link = event.target instanceof Element ? event.target.closest('a') : null;
  if (!link) return;
  followed.push(link.getAttribute('href') ?? '');
  event.preventDefault();
};

beforeEach(() => {
  fetchMock = vi.fn().mockResolvedValue(new Response(INDEX));
  vi.stubGlobal('fetch', fetchMock);
  followed = [];
  document.addEventListener('click', follow);
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.removeEventListener('click', follow);
});

async function openWith(keys: string) {
  const user = userEvent.setup();
  render(
    <>
      <input aria-label="Elsewhere" />
      <SearchDialog base="/ui/" />
    </>,
  );
  await user.keyboard(keys);
  return user;
}

describe('SearchDialog', () => {
  test.each([['{Meta>}k{/Meta}'], ['{Control>}k{/Control}'], ['/']])('%s opens the search', async (keys) => {
    await openWith(keys);
    const dialog = screen.getByRole('dialog', { name: 'Search' });
    const input = within(dialog).getByRole('combobox');
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-controls', within(dialog).getByRole('listbox').id);
  });

  test('/ does nothing while typing in a field', async () => {
    const user = userEvent.setup();
    render(
      <>
        <input aria-label="Elsewhere" />
        <SearchDialog base="/ui/" />
      </>,
    );
    await user.click(screen.getByRole('textbox', { name: 'Elsewhere' }));
    await user.keyboard('/');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Elsewhere' })).toHaveValue('/');
  });

  test('fetches the index once, from the base', async () => {
    const user = await openWith('/');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await user.keyboard('{Escape}');
    await user.keyboard('/');
    await screen.findByRole('dialog', { name: 'Search' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/ui/search-index.json');
  });

  test('groups results by page and marks the matches', async () => {
    const user = await openWith('/');
    await user.keyboard('window');
    const listbox = screen.getByRole('listbox');
    const groups = await within(listbox).findAllByRole('group', {}, { timeout: 5000 });
    expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual(['Dialog', 'Popover']);
    expect(within(groups[0]!).getAllByRole('option')).toHaveLength(2);
    expect(listbox.querySelector('mark')).toHaveTextContent('window');
  });

  test('moves the active option with the arrows, wrapping, and follows it with Enter', async () => {
    const user = await openWith('/');
    await user.keyboard('window');
    const input = screen.getByRole('combobox');
    const options = await screen.findAllByRole('option', {}, { timeout: 5000 });
    expect(input).toHaveAttribute('aria-activedescendant', options[0]!.id);
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowDown}');
    expect(input).toHaveAttribute('aria-activedescendant', options[1]!.id);
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(input).toHaveAttribute('aria-activedescendant', options[2]!.id);
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(followed).toEqual(['/ui/dialog/#focus']);
  });

  test('Escape closes and gives focus back to the search button', async () => {
    const user = userEvent.setup();
    render(<SearchDialog base="/ui/" />);
    await user.click(screen.getByRole('button', { name: /Search/ }));
    expect(screen.getByRole('dialog', { name: 'Search' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: /Search/ })).toHaveFocus();
  });

  test('says when nothing matches', async () => {
    const user = await openWith('/');
    await user.keyboard('zebra');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('No results for "zebra"'), {
      timeout: 5000,
    });
  });

  test('says when the index cannot be fetched', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await openWith('/');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Search is unavailable offline'), {
      timeout: 5000,
    });
  });

  test('a ?q= query opens the search with its results', async () => {
    window.history.replaceState(null, '', '/ui/?q=focus');
    try {
      render(<SearchDialog base="/ui/" />);
      const dialog = await screen.findByRole('dialog', { name: 'Search' });
      expect(within(dialog).getByRole('combobox')).toHaveValue('focus');
      await waitFor(() => expect(within(dialog).getByRole('status')).toHaveTextContent('1 result'), { timeout: 5000 });
    } finally {
      window.history.replaceState(null, '', '/');
    }
  });
});
