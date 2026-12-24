Pod::Spec.new do |s|
  s.name           = 'VideoEncoder'
  s.version        = '1.0.0'
  s.summary        = 'Writes frames drawn by Rodada to an MP4 file'
  s.description    = s.summary
  s.license        = 'UNLICENSED'
  s.author         = 'Rodada'
  s.homepage       = 'https://rodada.evuo.cc'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
