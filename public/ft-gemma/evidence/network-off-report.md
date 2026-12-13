# Closeby offline replay on an A100

After setup, the offline evaluation ran with network access disabled.
The two tests used the same clips, evaluation command and scripts.

## First run — failed the original comparison

The check compared the whole output folder. Timing and a directory name differed
in two run records, so the exact comparison failed. The frames, pose data,
windows, model margins and alert decisions agreed.

## Second run — passed the declared data comparison

The second check explicitly excluded execution metadata. All 8,804 frames,
24 pose records, two window files, two sets of model margins and ten alert-rule
fields matched. Connection checks succeeded before isolation and failed within
the isolated environment. The isolated run took 1,165 seconds.

This check covers prepared inputs on Linux. It does not establish performance
on a phone or tablet, or the ability to fetch initial dependencies offline.

Original report SHA-256 7ce77e72374da13f09a4d2dd8c341d77a6d27fdd1007080e48e94e3224763754
Second archive SHA-256 5f6bb211fc5e6f1f6a02cbf56a55c8c2768f68c8bd622154804de6daace2cba2
