#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const MAX_RULE_BYTES_CRLF = 24000;
const MACHINE_PATH_RX =
	/(?:[A-Za-z]:[/\\]Users[/\\][^/\s`"'<>]+|\/Users\/[^/\s`"'<>]+|[A-Za-z]:[/\\]IdeaProjects[/\\])/g;
const INCLUDE_RX = /@\[[^\]]*\]\(([^)]+)\)/g;

const parseArgs = (argv) => {
	const opts = {mode: 'check', root: process.cwd(), errors: []};
	for (let i = 0; i < argv.length; i += 1) {
		const arg = argv[i];
		if (arg === '--update') opts.mode = 'update';
		else if (arg === '--check') opts.mode = 'check';
		else if (arg === '--root') {
			if (!argv[i + 1] || argv[i + 1].startsWith('--')) {
				opts.errors.push('Flag --root requires a directory path argument.');
			} else {
				opts.root = path.resolve(argv[i + 1]);
				i += 1;
			}
		} else {
			opts.errors.push(`Unrecognized argument: ${arg}`);
		}
	}
	return opts;
};

const toLf = (raw) => raw.replace(/\r\n/g, '\n');
const toCrlf = (raw) => toLf(raw).replace(/\n/g, '\r\n');
const safeRealpath = (p) => (fs.realpathSync.native || fs.realpathSync)(p);

const stripFrontmatter = (raw) => {
	const lf = toLf(raw);
	const match = lf.match(/^---\n[\s\S]*?\n---(?:\n|$)/);
	return match ? lf.slice(match[0].length) : lf;
};

const hashLf = (raw) => {
	const lf = toLf(raw);
	return {
		sha256: crypto.createHash('sha256').update(lf, 'utf8').digest('hex'),
		bytes: Buffer.byteLength(lf, 'utf8')
	};
};

const isContainedPath = (root, candidate, mustExist = true) => {
	const absRoot = path.resolve(root);
	const absCandidate = path.resolve(candidate);
	const rel = path.relative(absRoot, absCandidate);
	if (rel.startsWith('..') || path.isAbsolute(rel)) {
		return {ok: false, reason: 'escapes repo root'};
	}
	if (!mustExist) return {ok: true, abs: absCandidate};
	let realRoot;
	let realCandidate;
	try {
		realRoot = safeRealpath(absRoot);
		realCandidate = safeRealpath(absCandidate);
	} catch {
		return {ok: false, reason: 'target not found'};
	}
	const realRel = path.relative(realRoot, realCandidate);
	if (realRel.startsWith('..') || path.isAbsolute(realRel)) {
		return {ok: false, reason: 'symlink escapes repo root'};
	}
	return {ok: true, abs: absCandidate, real: realCandidate};
};

const resolveRelativeSafe = (root, relPath, mustExist = true) => {
	const cleaned = String(relPath || '')
		.trim()
		.replace(/\\/g, '/');
	if (!cleaned || path.posix.isAbsolute(cleaned) || /^[A-Za-z]:/.test(cleaned)) {
		return {ok: false, reason: 'absolute or empty path'};
	}
	return isContainedPath(root, path.resolve(root, cleaned), mustExist);
};

const resolveAgyRulesDir = (root, errors) => {
	const cfgPath = path.join(root, '.gemini', 'config.json');
	if (fs.existsSync(cfgPath)) {
		let cfg;
		try {
			cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
		} catch (err) {
			errors.push(`Malformed JSON in .gemini/config.json: ${err.message}`);
			return path.join(root, '.agents', 'rules');
		}
		if (
			typeof cfg.personal_customization_dir === 'string' &&
			cfg.personal_customization_dir.trim()
		) {
			const res = resolveRelativeSafe(root, cfg.personal_customization_dir.trim(), false);
			if (!res.ok) {
				errors.push(
					`Invalid personal_customization_dir in .gemini/config.json (${res.reason})`
				);
				return path.join(root, '.agents', 'rules');
			}
			return path.join(res.abs, '.agents', 'rules');
		}
	}
	return path.join(root, '.agents', 'rules');
};

const parseFrontmatterTrigger = (raw) => {
	const lf = toLf(raw);
	const match = lf.match(/^---\n([\s\S]*?)\n---/);
	if (!match) return null;
	const triggerMatch = match[1].match(/^trigger:\s*([^\s#]+)/m);
	return triggerMatch ? triggerMatch[1].replace(/^['"]|['"]$/g, '') : null;
};

const expandBridgeIncludes = (root, filePath, raw, errors) => {
	const baseDir = path.dirname(filePath);
	const resolvedRealTargets = [];
	const expanded = toLf(raw).replace(INCLUDE_RX, (full, relTarget) => {
		const cleaned = relTarget.trim().replace(/\\/g, '/');
		if (!cleaned || path.posix.isAbsolute(cleaned) || /^[A-Za-z]:/.test(cleaned)) {
			errors.push(`Invalid include in ${path.relative(root, filePath)}: ${relTarget}`);
			return full;
		}
		const check = isContainedPath(root, path.resolve(baseDir, cleaned), true);
		if (!check.ok) {
			errors.push(
				`Broken include in ${path.relative(root, filePath)}: ${relTarget} (${check.reason})`
			);
			return full;
		}
		resolvedRealTargets.push(check.real);
		return stripFrontmatter(fs.readFileSync(check.abs, 'utf8'));
	});
	return {
		expandedBytes: Buffer.byteLength(toCrlf(expanded), 'utf8'),
		resolvedRealTargets
	};
};

const detectIndent = (raw) => (/^\t"/m.test(toLf(raw)) ? '\t' : 2);

const runUpdate = (root, manifestPath) => {
	const rawManifest = fs.readFileSync(manifestPath, 'utf8');
	const indent = detectIndent(rawManifest);
	const manifest = JSON.parse(rawManifest);
	if (!Array.isArray(manifest.files) || manifest.files.length === 0) {
		throw new Error('Manifest has no files entries to update.');
	}
	manifest.files = manifest.files.map((entry) => {
		const check = resolveRelativeSafe(root, entry.path, true);
		if (!check.ok) {
			throw new Error(`Invalid or missing manifest file ${entry.path}: ${check.reason}`);
		}
		const {sha256, bytes} = hashLf(fs.readFileSync(check.abs, 'utf8'));
		return {...entry, sha256, bytes};
	});
	manifest.updatedAt = new Date().toISOString().slice(0, 10);
	fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, indent)}\n`, 'utf8');
	console.log(
		`Updated ${manifest.files.length} manifest hashes in ${path.relative(root, manifestPath)}`
	);
};

const runCheck = (root, manifestPath) => {
	const errors = [];
	const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
	if (!Array.isArray(manifest.files) || manifest.files.length === 0) {
		errors.push('Manifest files array is empty.');
	}

	let filesChecked = 0;
	for (const entry of manifest.files || []) {
		filesChecked += 1;
		const check = resolveRelativeSafe(root, entry.path, true);
		if (!check.ok) {
			errors.push(`Manifest file error for ${entry.path}: ${check.reason}`);
			continue;
		}
		const raw = fs.readFileSync(check.abs, 'utf8');
		const {sha256, bytes} = hashLf(raw);
		if (sha256 !== entry.sha256) {
			errors.push(`Hash mismatch for ${entry.path}: expected ${entry.sha256}, got ${sha256}`);
		}
		if (entry.bytes !== undefined && bytes !== entry.bytes) {
			errors.push(`Byte size mismatch for ${entry.path}: expected ${entry.bytes}, got ${bytes}`);
		}
		const machineHits = raw.match(MACHINE_PATH_RX);
		if (machineHits) {
			errors.push(
				`Machine-local path in ${entry.path}: ${[...new Set(machineHits)].join(', ')}`
			);
		}
	}

	const rulesDir = resolveAgyRulesDir(root, errors);
	let bridgesChecked = 0;
	for (const bridgeName of manifest.requiredBridges || []) {
		bridgesChecked += 1;
		if (
			!bridgeName ||
			bridgeName.includes('/') ||
			bridgeName.includes('\\') ||
			bridgeName.includes('..')
		) {
			errors.push(`Invalid bridge filename in manifest: ${bridgeName}`);
			continue;
		}
		const bridgeCheck = isContainedPath(root, path.join(rulesDir, bridgeName), true);
		if (!bridgeCheck.ok) {
			errors.push(
				`Missing or invalid Antigravity bridge ${path.relative(root, path.join(rulesDir, bridgeName))}: ${bridgeCheck.reason}`
			);
			continue;
		}
		const raw = fs.readFileSync(bridgeCheck.abs, 'utf8');
		const trigger = parseFrontmatterTrigger(raw);
		if (trigger !== 'always_on') {
			errors.push(
				`Bridge ${path.relative(root, bridgeCheck.abs)} has trigger=${trigger}, expected always_on`
			);
		}
		const {expandedBytes, resolvedRealTargets} = expandBridgeIncludes(
			root,
			bridgeCheck.abs,
			raw,
			errors
		);
		const expectedTarget = resolveRelativeSafe(root, `.claude/rules/${bridgeName}`, true);
		if (!expectedTarget.ok) {
			errors.push(
				`Expected canonical rule missing for bridge ${bridgeName}: .claude/rules/${bridgeName}`
			);
		} else if (!resolvedRealTargets.includes(expectedTarget.real)) {
			errors.push(
				`Bridge ${path.relative(root, bridgeCheck.abs)} does not include .claude/rules/${bridgeName} via @[label](path)`
			);
		}
		if (expandedBytes > MAX_RULE_BYTES_CRLF) {
			errors.push(
				`Bridge ${path.relative(root, bridgeCheck.abs)} exceeds 24,000 B CRLF after expansion (${expandedBytes} B)`
			);
		}
	}

	if (errors.length > 0) {
		for (const err of errors) console.error(`FAIL: ${err}`);
		console.error(
			`Ruleset verification failed (${errors.length} error(s); scanned ${filesChecked} files, ${bridgesChecked} bridges).`
		);
		process.exitCode = 1;
		return;
	}

	console.log(
		`PASS: scanned ${filesChecked} manifest files and ${bridgesChecked} Antigravity bridges (rules dir: ${path.relative(root, rulesDir)}).`
	);
};

const main = () => {
	const opts = parseArgs(process.argv.slice(2));
	if (opts.errors.length > 0) {
		for (const err of opts.errors) console.error(`FAIL: ${err}`);
		process.exitCode = 1;
		return;
	}
	const manifestPath = path.join(opts.root, '.claude', 'ruleset-manifest.json');
	if (!fs.existsSync(manifestPath)) {
		console.error(`FAIL: manifest not found at ${manifestPath}`);
		process.exitCode = 1;
		return;
	}
	if (opts.mode === 'update') {
		runUpdate(opts.root, manifestPath);
		return;
	}
	runCheck(opts.root, manifestPath);
};

main();
