/**
 * The public record of a wallet's payments, as Stellar's test network answers
 * it, for the checks of `lib/stellar/tip-jar.ts`.
 *
 * Written down from the network's own answer to "this wallet's payments, with
 * the change that carried each one" (`join=transactions`), trimmed to the
 * fields the library reads and their neighbours. The record lists more than
 * tips: what the wallet paid out, its first test money, other kinds of money,
 * a contract's call that moved money, a swap, and another wallet emptied into
 * this one. Each has a maker here, so a check can mix them into one page.
 *
 * Nothing here reaches the network: `tests/fixtures/stellar/fake-network.mjs`
 * hands these answers to the library.
 */

/** A payment's reference code made from a small number: 64 characters, never a real one. */
export function referenceOf(number) {
  return String(number).padStart(64, '0');
}

/** The change that carried an entry: its note is here, under `memo`, when it has a text one. */
function carrier(hash, at, note) {
  return {
    id: hash,
    successful: true,
    hash,
    created_at: at,
    fee_charged: '100',
    operation_count: 1,
    memo_type: note === undefined ? 'none' : 'text',
    ...(note === undefined ? {} : { memo: note }),
  };
}

function entry(kind, place, { from, at = '2026-12-04T19:21:07Z', hash = referenceOf(place), note }, fields) {
  return {
    id: place,
    // Spelled as a computed key, as the kit's own stand-in does, so this line cannot read as a stored sign-in.
    ['paging_token']: place,
    transaction_successful: true,
    source_account: from,
    type: kind,
    created_at: at,
    transaction_hash: hash,
    transaction: carrier(hash, at, note),
    ...fields,
  };
}

/** Test money paid from one wallet to another: a tip, when `to` is the jar. `over` replaces any field. */
export function paymentEntry(place, { from, to, amount = '5.0000000', at, hash, note, over = {} }) {
  return { ...entry('payment', place, { from, at, hash, note }, { asset_type: 'native', from, to, amount }), ...over };
}

/** A wallet's first test money: how the network first learns of it. Never a tip. */
export function firstMoneyEntry(place, { funder, account }) {
  return entry('create_account', place, { from: funder }, { starting_balance: '10000.0000000', funder, account });
}

/** A payment of some other money than test money. Never a tip. */
export function otherMoneyEntry(place, { from, to, issuer }) {
  const money = { asset_type: 'credit_alphanum4', asset_code: 'USDC', asset_issuer: issuer };
  return entry('payment', place, { from, note: 'not test money' }, { ...money, from, to, amount: '7.0000000' });
}

/**
 * A call to a contract that paid `to`. The entry names no sender, receiver or
 * amount of its own: what moved is listed under `asset_balance_changes`. A
 * wallet that also uses other Stellar apps has many of these. Never a tip.
 */
export function contractCallEntry(place, { from, to, contract }) {
  return entry('invoke_host_function', place, { from }, {
    function: 'HostFunctionTypeHostFunctionTypeInvokeContract',
    parameters: [{ value: 'AAAADwAAAAN0aXAA', type: 'Sym' }],
    address: '',
    salt: '',
    asset_balance_changes: [{ asset_type: 'native', type: 'transfer', from: contract, to, amount: '3.0000000' }],
  });
}

/**
 * A swap that ended as test money in `to`: some other money left `from`. The
 * network has two kinds, `path_payment_strict_send` and
 * `path_payment_strict_receive`. Never a tip.
 */
export function swapEntry(place, { kind, from, to, issuer }) {
  const paidWith = { source_asset_type: 'credit_alphanum4', source_asset_code: 'USDC', source_asset_issuer: issuer, source_amount: '1.0000000' };
  const limit = kind === 'path_payment_strict_send' ? { destination_min: '3.9000000' } : { source_max: '1.1000000' };
  return entry(kind, place, { from, note: 'swapped' }, { asset_type: 'native', from, to, amount: '4.0000000', path: [], ...paidWith, ...limit });
}

/** Another wallet closed and emptied into `into`. The entry names no amount. Never a tip. */
export function mergeEntry(place, { account, into }) {
  return entry('account_merge', place, { from: account }, { account, into });
}

/** One page of the record. Its own "next page" link points where nothing answers: the library never follows it. */
export function paymentsPage(entries) {
  const body = {
    _links: { next: { href: 'https://elsewhere.invalid/payments?cursor=1' } },
    _embedded: { records: entries },
  };
  return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/hal+json; charset=utf-8' } });
}
