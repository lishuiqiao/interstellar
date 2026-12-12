# Trajectory, optics and model limits

[Back to the project](../README.en.md) · [简体中文](physics.md)

## Reading the timeline

| Playback time | Interpretation |
| --- | --- |
| 00:00–01:18 | Infall starts at 12 Schwarzschild radii. The capture stage begins at 00:40. The lab displays the reference orbit, proper time and error estimates. |
| 01:18–01:38 | The passage is fictional. Dashes replace external orbit readings on the bridge during this interval. |
| 01:38–02:08 | The white hole sequence samples the inbound reference trajectory in reverse. Its readings illustrate that reversal. |
| 02:08–02:30 | The fleet reaches its destination and the near-hole orbital demonstration ends. |

The film lasts 150 seconds. A nonlinear mapping between playback time and proper time gives more screen time to the region near the horizon. For the default trajectory the elapsed proper time from the starting point to the outer horizon is about 33,575.668 seconds.

## Reference trajectory

[physics.js](../src/physics.js) models a prograde equatorial Kerr orbit with specific energy $E=1$ and Carter constant $Q=0$. The defaults are $M=10^8 M_\odot$, dimensionless spin $\chi=0.6$ and angular momentum parameter $h=1.45$. The code uses $GM_\odot=1.3271244\times10^{20}\ \mathrm{m^3/s^2}$.

$$
R_s=\frac{2GM}{c^2},\qquad r_+=\frac{R_s}{2}\left(1+\sqrt{1-\chi^2}\right)
$$

Normalize lengths by $R_s$. Define $x=r/R_s$, $s=c\tau/R_s$, $a=\chi/2$, $h=L_z/(cR_s)$ and $j=h-a$. Primes denote derivatives with respect to $s$.

$$
F(x)=\frac1x-\frac{h^2}{x^2}+\frac{j^2}{x^3},\qquad x'=u,\qquad u'=-\frac{1}{2x^2}+\frac{h^2}{x^3}-\frac{3j^2}{2x^4}
$$

$$
\psi'=\frac{1}{x^2}\left[j+a\frac{x^2+j^2}{x^2-aj-x^2u}\right]
$$

The initial velocity is $u=-\sqrt{F(12)}$. The ingoing Kerr azimuth avoids the coordinate singularity at the outer horizon. When spin changes, the interface limits angular momentum to keep the trajectory within the capture range.

## Checking numerical error

1. Select the coarse RK4 step in the lab. The solver advances two trajectories using a full step and two half steps. Bisection locates the horizon crossing. The solver integrates from the preceding sample to the requested display time.
2. The radial residual is $|u^2-F(x)|$. The Richardson radial error estimate is $|r_\mathrm{coarse}-r_\mathrm{fine}|/15$ at the most recent synchronized integration node.
3. Expand 积分收敛检验. [convergence.js](../src/convergence.js) independently evaluates proper time from the first integral with 16-point Gauss–Legendre quadrature, panel doubling and compensated summation.

$$
\tau_\mathrm{ref}=\frac{R_s}{c}\int_{r_+/R_s}^{12}\frac{dx}{\sqrt{F(x)}}
$$

At the default coarse step of 1/32, the fine trajectory's arrival time differs from this reference by about 2.15 microseconds. The table shows observed order only when both adjacent errors exceed the estimated rounding noise. Numerical convergence checks the integration. It does not validate the cinematic camera, the material distribution or the fictional passage.

## Gravity, tides and formation

- The gravity field display gives the Newtonian comparison value $GM/r^2$. An ideal freely falling observer has zero proper acceleration. The displayed relative speed uses a zero-angular-momentum observer and the exterior limit at the horizon.
- The tidal display uses the short-baseline approximation $\Delta a=(2+3j^2/x^2)GM D/r^3$ along the principal stretching direction. The default baseline is $D=1200\ \mathrm{m}$. At a fixed point on the orbit the reading is proportional to this distance.
- Manual control acts within the local formation. The model omits mutual gravitational forces between the nine ships. Hulls, formation and camera distances use a separate visual scale.
- [spacing.js](../src/spacing.js) encloses the nine meshes in bounding spheres. It checks the minimum clearance of all 36 pairs between successive displayed frames, keeping a margin of 0.64 scene units. Seeking solves a fresh formation. Engine glow and trails are visual effects.

## Optical approximations

The [ray solver](../src/rays.glsl) starts from a distant screen and advances inverse radius and the cosine of polar angle in Mino time. The [lookup table](../src/trace.frag) stores the first two equatorial crossings. A change in spin or required table size triggers a rebuild. The shader samples the result by direction during flight. Spherical photon orbits define the shadow. Starlight deflection and higher-order rings use compressed, spherically symmetric data. The nebula is cached by 3D direction.

The disc texture, frequency-shift colors, field of view, camera motion and crossing are artistic approximations. The model omits radiative fluid dynamics and full ray bundles for a moving bridge observer.

## Further reading

- [Kip Thorne on the design of Gargantua](https://www.its.caltech.edu/~kip/index.html/PubScans/VI-59.pdf)
- [James et al. on gravitational lensing by a spinning black hole](https://arxiv.org/abs/1502.03808)
- [KerrGeoPy trajectory equations](https://kerrgeopy.readthedocs.io/en/latest/notebooks/Trajectory.html)
- [Tidal tensor and principal stretching eigenvalues in Kerr spacetime](https://academic.oup.com/mnras/article/527/3/6233/7453654)
- [NASA's accretion disc visualization](https://science.nasa.gov/svs/black-hole-accretion-disk-visualization/)
