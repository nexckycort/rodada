Pod::Spec.new do |s|
  s.name           = 'CrashAlarm'
  s.version        = '1.0.0'
  s.summary        = 'Impact detection and alarm for Rodada'
  s.description    = 'Impact detection and alarm for Rodada'
  s.license        = 'UNLICENSED'
  s.author         = 'Rodada'
  s.homepage       = 'https://rodada.evuo.cc'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
